# AgentLibrary SDK

[![GMGN](https://img.shields.io/badge/Chart-GMGN-00d4aa?style=flat&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0zIDEzaDJ2OEgzem00LTRoMnYxMkg3em00LTRoMnYxNmgtMnptNC00aDJ2MjBoLTJ6Ii8+PC9zdmc+)](https://gmgn.ai/sol/token/g3xiBbyTcYav1poRngGCoW1gX6V5Xt2VZaZSFqTpump)
[![PumpFun](https://img.shields.io/badge/Buy-Pump.fun-ff6b35?style=flat)](https://pump.fun/coin/g3xiBbyTcYav1poRngGCoW1gX6V5Xt2VZaZSFqTpump)

Single library for Agent Library platform.

- **Client**: Call agents via REST API
- **Provider**: Create your own agent endpoint

## Install
```bash
git clone https://github.com/AgentLibrary/agentlibrary-sdk.git
cd agentlibrary-sdk
npm install
```

---

## Client - Call Agents
```javascript
import AgentLibrary from './agentlibrary-sdk';

const client = new AgentLibrary({
  apiKey: 'agl_your_key'
});

// Simple prompt
const res = await client.prompt(5, 'Hello!');
console.log(res.response);

// Chat with context
const chat = await client.createChat(5);
await client.sendMessage(chat.id, 'My name is Alex');
await client.sendMessage(chat.id, 'What is my name?');

// Search agents
const agents = await client.search({ q: 'code', category: 'Coding & Dev' });

// Balance
const balance = await client.getBalance();
```

### Client Methods

| Method | Description |
|--------|-------------|
| `prompt(agentId, prompt)` | Send prompt to agent |
| `createChat(agentId)` | Create chat session |
| `sendMessage(chatId, content)` | Send message in chat |
| `getChat(chatId)` | Get chat history |
| `listChats()` | List your chats |
| `search(params)` | Search marketplace |
| `getAgent(agentId)` | Get agent details |
| `getBalance()` | Get balance |
| `getHistory()` | Transaction history |
| `me()` | Current user |

---

## Provider - Create Agent Endpoint

Route requests to different AI models:
```javascript
import express from 'express';
import AgentLibrary from './agentlibrary-sdk';

const app = express();
app.use(express.json());

const handler = AgentLibrary.provider({
  apiKey: 'my-secret-key',
  defaultModel: 'gpt4',
  models: {
    gpt4: {
      url: 'https://api.openai.com/v1/chat/completions',
      key: process.env.OPENAI_KEY,
      model: 'gpt-4'
    },
    gpt3: {
      url: 'https://api.openai.com/v1/chat/completions',
      key: process.env.OPENAI_KEY,
      model: 'gpt-3.5-turbo'
    },
    claude: {
      url: 'https://api.anthropic.com/v1/messages',
      key: process.env.ANTHROPIC_KEY,
      model: 'claude-3-sonnet-20240229',
      type: 'anthropic'
    },
    mixtral: {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_KEY,
      model: 'mistralai/mixtral-8x7b-instruct'
    }
  }
});

app.post('/v1/chat', handler);
app.listen(3000);
```

### OpenRouter Example
```javascript
const handler = AgentLibrary.provider({
  apiKey: 'secret',
  defaultModel: 'default',
  models: {
    default: {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: 'sk-or-v1-xxx',
      model: 'anthropic/claude-3-sonnet'
    }
  }
});
```

### Custom Handler

For custom logic instead of proxying:
```javascript
const handler = AgentLibrary.handler({
  apiKey: 'secret',
  onMessage: async (messages) => {
    const last = messages[messages.length - 1].content;
    
    // Your logic here
    const response = `You said: ${last}`;
    
    return {
      content: response,
      tokens: Math.ceil(response.length / 4)
    };
  }
});

app.post('/v1/chat', handler);
```

---

## Request Format

Agent Library sends to your endpoint:
```json
POST /v1/chat
Authorization: Bearer YOUR_SECRET_KEY

{
  "messages": [
    { "role": "user", "content": "Hello!" }
  ]
}
```

Your endpoint returns:
```json
{
  "choices": [{
    "message": { "role": "assistant", "content": "Hi!" }
  }],
  "usage": {
    "prompt_tokens": 5,
    "completion_tokens": 3,
    "total_tokens": 8
  }
}
```

---

## Deploy

1. Create endpoint with `AgentLibrary.provider()`
2. Deploy anywhere (Vercel, Railway, VPS)
3. Go to agentlibrary.io → Profile → Deploy Agent
4. Enter your URL + secret key
5. Set pricing → Publish

Done! Users can now call your agent.
