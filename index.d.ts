export interface ClientConfig {
  apiKey?: string;
  baseUrl?: string;
}

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface PromptResponse {
  response: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    total_cost: number;
  };
  balance: number;
}

export interface Chat {
  id: number;
  agent_name: string;
  messages: Message[];
}

export interface ChatResponse {
  role: 'assistant';
  content: string;
  tokens: number;
  cost: number;
  balance: number;
}

export interface Agent {
  id: number;
  name: string;
  description: string;
  category: string;
  price_input: number;
  price_output: number;
  rating: number;
}

export interface SearchResult {
  agents: Agent[];
  pagination: { page: number; total: number };
}

export interface Balance {
  balance: number;
  depositAddress: string;
}

export interface ModelConfig {
  url: string;
  key: string;
  model: string;
  type?: 'openai' | 'anthropic';
  maxTokens?: number;
  options?: Record<string, any>;
}

export interface ProviderConfig {
  apiKey?: string;
  models: Record<string, ModelConfig>;
  defaultModel?: string;
}

export interface HandlerConfig {
  apiKey?: string;
  onMessage: (messages: Message[]) => Promise<{ content: string; tokens?: number; promptTokens?: number }>;
}

type ExpressHandler = (req: any, res: any) => Promise<void>;

declare class AgentLibrary {
  constructor(config?: ClientConfig);
  
  // Client
  prompt(agentId: number, prompt: string): Promise<PromptResponse>;
  createChat(agentId: number): Promise<{ id: number; agent_name: string }>;
  sendMessage(chatId: number, content: string): Promise<ChatResponse>;
  getChat(chatId: number): Promise<Chat>;
  listChats(): Promise<Chat[]>;
  search(params?: { q?: string; category?: string; page?: number; limit?: number }): Promise<SearchResult>;
  getAgent(agentId: number): Promise<Agent>;
  getBalance(): Promise<Balance>;
  getHistory(params?: { type?: string; limit?: number }): Promise<{ history: any[]; total: number }>;
  me(): Promise<any>;
  
  // Provider
  static provider(config: ProviderConfig): ExpressHandler;
  static handler(config: HandlerConfig): ExpressHandler;
}

export default AgentLibrary;
export { AgentLibrary };
