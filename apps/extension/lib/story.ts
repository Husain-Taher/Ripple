import type { Footprint } from '@ripple/schema';

/**
 * Returns one calm, plain-language sentence summarizing today's usage
 * based on observed user activity (request sizes, reasoning, and thread depth).
 */
export function story(rows: Footprint[]): string {
  if (rows.length === 0) {
    return 'No AI replies yet today. Ask something and watch the first drop.';
  }

  const totalEnergy = rows.reduce((sum, r) => sum + r.energyWh.likely, 0);
  const largeEnergy = rows
    .filter((r) => r.size === 'large')
    .reduce((sum, r) => sum + r.energyWh.likely, 0);

  if (totalEnergy > 0 && largeEnergy > totalEnergy * 0.5) {
    const largeCount = rows.filter((r) => r.size === 'large').length;
    return `Most of today came from ${largeCount} large ${largeCount === 1 ? 'request' : 'requests'}.`;
  }

  const reasoningCount = rows.filter((r) => r.hasReasoning).length;
  if (reasoningCount >= 3) {
    return 'Several replies today used extended thinking steps.';
  }

  const deepThreads = rows.filter((r) => (r.turnCount ?? 0) >= 12).length;
  if (deepThreads >= 2) {
    return 'Long back-and-forth threads made up most of today’s load.';
  }

  const smallCount = rows.filter((r) => r.size === 'small').length;
  if (smallCount >= 6) {
    return 'Try asking related things in one message.';
  }

  return 'A light day so far.';
}

export interface HabitSuggestion {
  id: string;
  title: string;
  detail: string;
  howTo: string;
}

export function habitSuggestion(rows: Footprint[]): HabitSuggestion {
  const deepThreads = rows.filter((r) => (r.turnCount ?? 0) >= 12).length;
  if (deepThreads >= 2) {
    return {
      id: 'fresh-chat',
      title: 'Start a fresh chat when you switch topics',
      detail: 'Long threads re-read earlier messages on every new reply.',
      howTo: 'Open a new chat for a new task instead of scrolling one long thread.',
    };
  }

  const largeCount = rows.filter((r) => r.size === 'large').length;
  if (largeCount >= 2) {
    return {
      id: 'ask-concise',
      title: 'Ask for a short answer when you only need the gist',
      detail: 'Long replies take several times more energy than short ones.',
      howTo: 'Add "in 3 bullet points" or "keep it brief" at the end of your question.',
    };
  }

  const smallCount = rows.filter((r) => r.size === 'small').length;
  if (smallCount >= 5) {
    return {
      id: 'batch-questions',
      title: 'Ask related things in one message',
      detail: 'Each separate reply starts a fresh pass.',
      howTo: 'Group two or three follow-up questions together when you can.',
    };
  }

  return {
    id: 'pick-right-tool',
    title: 'Use a quick search for simple facts',
    detail: 'Looking up a date, weather, or a web link uses a fraction of an AI reply.',
    howTo: 'Save AI chats for drafting, explaining, or working through tricky problems.',
  };
}
