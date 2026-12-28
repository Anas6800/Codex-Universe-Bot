const mongoose = require('mongoose');
const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const GuildConfig = require('../../models/GuildConfig');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('autorole')
    .setDescription('Configure the automatic role given to new members when they join')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((subcommand) =>
      subcommand
        .setName('set')
        .setDescription('Set the role automatically assigned to new members')
        .addRoleOption((option) =>
          option
            .setName('role')
            .setDescription('The role to assign to new members')
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('disable')
        .setDescription('Disable automatic role assignment')
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('status')
        .setDescription('View the current auto-role configuration')
    ),

  async execute(interaction) {
    if (mongoose.connection.readyState !== 1) {
      return interaction.reply({
        content: 'The database is currently unavailable. Please try again shortly.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'set') {
      const role = interaction.options.getRole('role', true);
      const botMember = interaction.guild.members.me;

      if (role.id === interaction.guild.id) {
        return interaction.reply({
          content: 'You cannot set `@everyone` as the auto-role.',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (role.managed) {
        return interaction.reply({
          content: 'That role is managed by an integration or bot and cannot be assigned manually.',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return interaction.reply({
          content: 'I need the **Manage Roles** permission to assign roles to new members.',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content:
            `I cannot assign ${role} because it is higher than or equal to my highest role. ` +
            'Move my bot role above it in **Server Settings → Roles** and try again.',
          flags: MessageFlags.Ephemeral,
        });
      }

      await GuildConfig.findOneAndUpdate(
        { guildId: interaction.guild.id },
        { autoRoleId: role.id },
        { upsert: true, new: true }
      );

      logger.info(
        `[AUTOROLE] ${interaction.user.tag} set auto-role to "@${role.name}" (${role.id}) in "${interaction.guild.name}".`
      );

      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle('Auto-Role Enabled')
        .setDescription(`New members joining **${interaction.guild.name}** will now automatically receive ${role}.`)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (subcommand === 'disable') {
      await GuildConfig.findOneAndUpdate(
        { guildId: interaction.guild.id },
        { autoRoleId: null },
        { upsert: true }
      );

      logger.info(`[AUTOROLE] ${interaction.user.tag} disabled auto-role in "${interaction.guild.name}".`);

      const embed = new EmbedBuilder()
        .setColor(0xed4245)
        .setTitle('Auto-Role Disabled')
        .setDescription('New members will no longer be automatically assigned a role.')
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (subcommand === 'status') {
      const config = await GuildConfig.findOne({ guildId: interaction.guild.id });
      const role = config?.autoRoleId ? interaction.guild.roles.cache.get(config.autoRoleId) : null;

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('Auto-Role Status')
        .setDescription(
          role
            ? `Auto-role is **enabled** and set to ${role}.`
            : config?.autoRoleId
              ? 'Auto-role was configured, but that role no longer exists. Please run `/autorole set` again.'
              : 'Auto-role is currently **disabled**. Use `/autorole set` to enable it.'
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  },
};
