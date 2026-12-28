const mongoose = require('mongoose');
const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const Warning = require('../../models/Warning');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Issue a formal warning to a server member')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option
        .setName('target')
        .setDescription('The member to warn')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Reason for the warning')
        .setRequired(true)
        .setMaxLength(500)
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser('target', true);
    const reason = interaction.options.getString('reason', true).trim();

    if (targetUser.id === interaction.user.id) {
      return interaction.reply({
        content: 'You cannot warn yourself.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (targetUser.bot) {
      return interaction.reply({
        content: 'You cannot warn a bot.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (targetUser.id === interaction.guild.ownerId) {
      return interaction.reply({
        content: 'You cannot warn the server owner.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
    if (!targetMember) {
      return interaction.reply({
        content: 'That user is not currently in this server.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const isOwner = interaction.user.id === interaction.guild.ownerId;
    if (
      !isOwner &&
      targetMember.roles.highest.position >= interaction.member.roles.highest.position
    ) {
      return interaction.reply({
        content: 'You cannot warn a member with an equal or higher role than yours.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return interaction.reply({
        content: 'The database is currently unavailable. Please try again shortly.',
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply();

    await Warning.create({
      guildId: interaction.guild.id,
      userId: targetUser.id,
      moderatorId: interaction.user.id,
      reason,
    });

    const totalWarnings = await Warning.countDocuments({
      guildId: interaction.guild.id,
      userId: targetUser.id,
    });

    let dmSent = true;
    try {
      const dmEmbed = new EmbedBuilder()
        .setColor(0xfee75c)
        .setTitle(`You have been warned in ${interaction.guild.name}`)
        .addFields(
          { name: 'Reason', value: reason },
          { name: 'Total Warnings', value: `${totalWarnings}`, inline: true }
        )
        .setTimestamp();

      await targetUser.send({ embeds: [dmEmbed] });
    } catch {
      dmSent = false;
    }

    logger.info(
      `[WARN] ${interaction.user.tag} warned ${targetUser.tag} in "${interaction.guild.name}" (total: ${totalWarnings}): ${reason}`
    );

    const replyEmbed = new EmbedBuilder()
      .setColor(0xfee75c)
      .setTitle('Member Warned')
      .setThumbnail(targetUser.displayAvatarURL({ size: 128 }))
      .addFields(
        { name: 'Member', value: `${targetUser.tag} (\`${targetUser.id}\`)`, inline: true },
        { name: 'Moderator', value: `${interaction.user.tag}`, inline: true },
        { name: 'Total Warnings', value: `${totalWarnings}`, inline: true },
        { name: 'Reason', value: reason, inline: false }
      )
      .setFooter({
        text: dmSent
          ? 'User was notified via DM.'
          : 'Could not DM user (DMs may be disabled).',
      })
      .setTimestamp();

    await interaction.editReply({ embeds: [replyEmbed] });
  },
};
