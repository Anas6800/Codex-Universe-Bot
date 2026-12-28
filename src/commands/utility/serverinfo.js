const {
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  ChannelType,
} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Display information about the current server')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const { guild } = interaction;
    const owner = await guild.fetchOwner();
    const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);

    const channels = guild.channels.cache;
    const textChannels = channels.filter((c) => c.type === ChannelType.GuildText).size;
    const voiceChannels = channels.filter((c) => c.type === ChannelType.GuildVoice).size;
    const categories = channels.filter((c) => c.type === ChannelType.GuildCategory).size;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(guild.name)
      .setThumbnail(guild.iconURL({ size: 256 }))
      .addFields(
        { name: 'Server ID', value: `\`${guild.id}\``, inline: true },
        { name: 'Owner', value: `${owner.user.tag}`, inline: true },
        { name: 'Members', value: `${guild.memberCount}`, inline: true },
        {
          name: 'Channels',
          value: `Text: ${textChannels} | Voice: ${voiceChannels} | Categories: ${categories}`,
          inline: false,
        },
        { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
        {
          name: 'Boosts',
          value: `Tier ${guild.premiumTier} (${guild.premiumSubscriptionCount ?? 0} boosts)`,
          inline: true,
        },
        {
          name: 'Created',
          value: `<t:${createdTimestamp}:F> (<t:${createdTimestamp}:R>)`,
          inline: false,
        }
      )
      .setFooter({ text: `Requested by ${interaction.user.tag}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
