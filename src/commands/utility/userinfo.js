const {
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Display information about a user')
    .setContexts(InteractionContextType.Guild)
    .addUserOption((option) =>
      option
        .setName('target')
        .setDescription('The user to inspect (defaults to yourself)')
        .setRequired(false)
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser('target') ?? interaction.user;
    const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

    const createdTimestamp = Math.floor(targetUser.createdTimestamp / 1000);
    const joinedTimestamp = member?.joinedTimestamp
      ? Math.floor(member.joinedTimestamp / 1000)
      : null;

    const roles = member
      ? member.roles.cache
          .filter((role) => role.id !== interaction.guild.id)
          .sort((a, b) => b.position - a.position)
          .map((role) => role.toString())
      : [];

    const roleDisplay =
      roles.length > 0
        ? roles.slice(0, 10).join(', ') + (roles.length > 10 ? ` (+${roles.length - 10} more)` : '')
        : 'None';

    const embed = new EmbedBuilder()
      .setColor(member?.displayColor || 0x5865f2)
      .setTitle(targetUser.tag)
      .setThumbnail(targetUser.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'User ID', value: `\`${targetUser.id}\``, inline: true },
        { name: 'Bot', value: targetUser.bot ? 'Yes' : 'No', inline: true },
        {
          name: 'Account Created',
          value: `<t:${createdTimestamp}:F> (<t:${createdTimestamp}:R>)`,
          inline: false,
        },
        {
          name: 'Joined Server',
          value: joinedTimestamp
            ? `<t:${joinedTimestamp}:F> (<t:${joinedTimestamp}:R>)`
            : 'Not a member of this server',
          inline: false,
        },
        {
          name: `Roles (${roles.length})`,
          value: roleDisplay,
          inline: false,
        }
      )
      .setFooter({ text: `Requested by ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
