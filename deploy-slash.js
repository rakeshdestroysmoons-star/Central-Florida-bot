const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
const config = require('./config');

const commands = [];
const commandsPath = path.join(__dirname, 'slash-commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if ('data' in command && 'execute' in command) {
    commands.push(command.data.toJSON());
  }
}

const rest = new REST().setToken(config.token);

(async () => {
  try {
    if (!config.clientId || !config.guildId) {
      console.error('CLIENT_ID and GUILD_ID must be set in .env before deploying slash commands.');
      process.exit(1);
    }

    console.log(`Registering ${commands.length} slash command(s)...`);

    const data = await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: commands },
    );

    console.log(`Successfully registered ${data.length} slash command(s): ${data.map(c => c.name).join(', ')}`);
  } catch (error) {
    console.error(error);
  }
})();
