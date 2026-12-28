const mongoose = require('mongoose');
const { Events, PermissionFlagsBits } = require('discord.js');
const GuildConfig = require('../models/GuildConfig');
const logger = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    if (member.user.bot) return;
    if (mongoose.connection.readyState !== 1) return;

    const config = await GuildConfig.findOne({ guildId: member.guild.id });
    if (!config?.autoRoleId) return;

    const role = member.guild.roles.cache.get(config.autoRoleId);
    if (!role) {
      logger.warn(
        `[AUTOROLE] Configured role ${config.autoRoleId} was not found in "${member.guild.name}".`
      );
      return;
    }

    const botMember = member.guild.members.me;
    if (!botMember?.permissions.has(PermissionFlagsBits.ManageRoles)) {
      logger.warn(`[AUTOROLE] Missing Manage Roles permission in "${member.guild.name}".`);
      return;
    }

    if (role.position >= botMember.roles.highest.position) {
      logger.warn(
        `[AUTOROLE] Cannot assign "@${role.name}" in "${member.guild.name}" because it is above or equal to the bot's highest role.`
      );
      return;
    }

    try {
      await member.roles.add(role, 'Codex Universe Bot Auto-Role');
      logger.info(`[AUTOROLE] Assigned "@${role.name}" to ${member.user.tag} in "${member.guild.name}".`);
    } catch (error) {
      logger.error(
        `[AUTOROLE] Failed to assign "@${role.name}" to ${member.user.tag} in "${member.guild.name}"`,
        error
      );
    }
  },
};
