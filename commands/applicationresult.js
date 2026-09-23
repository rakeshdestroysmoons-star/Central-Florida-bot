const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { hasRankOrHigher } = require('../utils/rankCheck');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('applicationresult')
    .setDescription('Application result')
    .addStringOption(option =>
      option.setName('result').setDescription('Application result').setRequired(true)
        .addChoices({ name: 'Accepted', value: 'Accepted' }, { name: 'Denied', value: 'Denied' }))
    .addUserOption(option =>
      option.setName('user1').setDescription('The applicant').setRequired(true))
    .addStringOption(option =>
      option.setName('reason').setDescription('Additional reason/notes (optional)').setRequired(false)),

  async execute(interaction) {
    if (!hasRankOrHigher(interaction.member, config.highRankRoleId)) {
      return interaction.reply({ content: 'You need to be High Rank/Internal Affairs or higher to use this.', flags: MessageFlags.Ephemeral });
    }

    const result = interaction.options.getString('result');
    const applicant = interaction.options.getUser('user1');
    const reason = interaction.options.getString('reason');
    const isAccepted = result === 'Accepted';

    let description;
    if (isAccepted) {
      description =
        `**Congratulations!** After careful review and deliberation your ${config.communityName} Staff Application has been **Officially Accepted.**\n\n` +
        `Please refer to ${config.traineeInfoChannelId ? `<#${config.traineeInfoChannelId}>` : '#trainee-information'} to guide you through the training process before you become a permanent member of the ${config.communityName} staff team. ` +
        `If you have any questions please feel welcome to reach out via an ${config.supportTicketChannelId ? `<#${config.supportTicketChannelId}>` : '#support'} ticket.`;
    } else {
      description =
        `*Unfortunately,* after careful review and deliberation your ${config.communityName} Staff Application has been **Officially Denied.**\n\n` +
        `We appreciate you putting the effort in to complete an application and we are pleased to inform you that you may reapply whenever you are ready if you still hope to be a part of our team. ` +
        `If you have any questions please feel welcome to reach out via an ${config.supportTicketChannelId ? `<#${config.supportTicketChannelId}>` : '#support'} ticket.`;
    }

    if (reason) description += `\n\n**Additional Notes:** ${reason}`;

    const embed = new EmbedBuilder()
      .setColor(isAccepted ? 0x2ECC71 : 0xE74C3C)
      .setTitle(`Staff Application Result: ${result}`)
      .setDescription(description)
      .setFooter({ text: `Reviewed by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    if (config.applicationResultLogoUrl) embed.setThumbnail(config.applicationResultLogoUrl);
    if (config.applicationResultBannerUrl) embed.setImage(config.applicationResultBannerUrl);

    const sentMessage = await interaction.channel.send({ content: `${applicant}`, embeds: [embed] });

    await sentMessage.startThread({ name: 'Feedback', autoArchiveDuration: 1440 }).catch(() => {});

    await interaction.reply({ content: 'Application result posted.', flags: MessageFlags.Ephemeral });
  },
};
