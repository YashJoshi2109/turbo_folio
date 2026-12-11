/**
 * Golden retrieval set for the copilot. Each question lists chunk-id prefixes that a correct
 * answer must draw from. A question "hits" when at least one picked chunk matches a prefix;
 * compound questions list one prefix group per part and score only when every part is covered.
 * Written by hand against the résumé and case studies; used by scripts/eval and the Inspector chart.
 */
export type GoldenQ = { q: string; parts: string[][] };

export const golden: GoldenQ[] = [
  { q: 'who is yash joshi', parts: [['profile-']] },
  { q: 'what does he do today at UT Arlington', parts: [['profile-today', 'exp-0-']] },
  { q: 'tell me about quanttrade', parts: [['proj-quanttrade-ai-']] },
  { q: 'what is the inference latency of the llama 3 model', parts: [['proj-quanttrade-ai-', 'cap-3']] },
  { q: 'how does the promo effectiveness agent work', parts: [['proj-promo-effectiveness-agent-']] },
  { q: 'what is the text2sql project', parts: [['proj-kpi-agents-text2sql-']] },
  { q: 'how much faster did the multi agent system make analytics', parts: [['proj-kpi-agents-text2sql-', 'stat-0', 'exp-0-b2']] },
  { q: 'what are the four phases of the snowflake mlops framework', parts: [['proj-snowflake-mlops-framework-', 'cap-2', 'exp-0-b3']] },
  { q: 'how did he forecast demand', parts: [['proj-causal-demand-planning-', 'cap-1']] },
  { q: 'what is negotiationarena', parts: [['proj-negotiation-arena-']] },
  { q: 'what is merchant pulse', parts: [['proj-merchant-pulse-']] },
  { q: 'how does the sear lab inventory work offline', parts: [['proj-sear-lab-inventory-']] },
  { q: 'what research has he published', parts: [['pub-']] },
  { q: 'sepsis prediction paper', parts: [['pub-0', 'more-0']] },
  { q: 'what is his tech stack for mlops', parts: [['skill-3', 'cap-2']] },
  { q: 'where did he study', parts: [['edu-']] },
  { q: 'how can i contact him', parts: [['contact-']] },
  { q: 'what did he do at larsen and toubro', parts: [['exp-1-']] },
  { q: 'what did he do at januz universal', parts: [['exp-2-']] },
  { q: 'how does he evaluate agents', parts: [['cap-4', 'proj-quanttrade-ai-']] },
  { q: 'what is his approach to building ml systems', parts: [['appr-']] },
  { q: 'which certifications does he have', parts: [['edu-certs']] },
  { q: 'what are his hardest design decisions', parts: [['-decision']] },
  { q: 'what limits does merchant pulse have', parts: [['proj-merchant-pulse-limit']] },
  { q: 'what has he built with LLM agents and what results did it get', parts: [['proj-kpi-agents-text2sql-', 'proj-promo-effectiveness-agent-', 'proj-quanttrade-ai-', 'cap-0'], ['-result', 'stat-']] },
  { q: 'compare quanttrade and merchant pulse', parts: [['proj-quanttrade-ai-'], ['proj-merchant-pulse-']] },
  { q: 'his experience and his publications', parts: [['exp-'], ['pub-']] },
  { q: 'forecasting and mlops work', parts: [['proj-causal-demand-planning-', 'cap-1'], ['proj-snowflake-mlops-framework-', 'cap-2']] },
  { q: 'what is the sharpe ratio', parts: [['proj-quanttrade-ai-numbers', 'proj-quanttrade-ai-result']] },
  { q: 'how many retail locations are automated', parts: [['stat-1', 'exp-0-b5', 'proj-']] },
  { q: 'why should we hire him', parts: [['stat-'], ['cap-'], ['proj-']] },
  { q: 'what makes him a good fit for an ML engineer role', parts: [['stat-'], ['cap-'], ['proj-']] },
  { q: 'tell me everything about his skills and use cases solved', parts: [['stat-'], ['cap-'], ['proj-']] },
];

export const hit = (pickedIds: string[], g: GoldenQ) =>
  g.parts.every((alts) => pickedIds.some((id) => alts.some((p) => id.startsWith(p) || id.includes(p))));
