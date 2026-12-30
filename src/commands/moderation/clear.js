const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Bulk delete recent messages in this channel (1–100)')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((option) =>
      option
        .setName('amount')
        .setDescription('Number of messages to delete (1–100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('Optional: only delete messages from this user')
        .setRequired(false)
    ),

  async execute(interaction) {
    const amount = interaction.options.getInteger('amount', true);
    const targetUser = interaction.options.getUser('user');
    const channel = interaction.channel;

    const botPermissions = channel?.permissionsFor(interaction.guild.members.me);
    if (!botPermissions?.has(PermissionFlagsBits.ManageMessages)) {
      return interaction.reply({
        content: 'I need the **Manage Messages** permission in this channel to clear messages.',
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    let deleted;

    if (targetUser) {
      const fetched = await channel.messages.fetch({ limit: 100 });
      const userMessages = fetched
        .filter((msg) => msg.author.id === targetUser.id)
        .first(amount);

      if (userMessages.length === 0) {
        return interaction.editReply({
          content: `No recent messages found from ${targetUser.tag} in this channel.`,
        });
      }

      deleted = await channel.bulkDelete(userMessages, true);
    } else {
      deleted = await channel.bulkDelete(amount, true);
    }

    if (deleted.size === 0) {
      return interaction.editReply({
        content:
          'No messages were deleted. Discord does not allow bulk-deleting messages older than **14 days**.',
      });
    }

    logger.info(
      `[CLEAR] ${interaction.user.tag} cleared ${deleted.size} message(s) in #${channel.name}` +
        (targetUser ? ` (user: ${targetUser.tag})` : '')
    );

    const skippedNote =
      deleted.size < amount && !targetUser
        ? ' *(Messages older than 14 days cannot be bulk-deleted by Discord.)*'
        : '';

    const targetNote = targetUser ? ` from **${targetUser.tag}**` : '';

    await interaction.editReply({
      content: `Cleared **${deleted.size}** message(s)${targetNote} in ${channel}.${skippedNote}`,
    });
  },
};
