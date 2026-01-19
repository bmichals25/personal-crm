import { CreateContactInput, RelationshipStrength } from '@/types/database';

/**
 * Parse a natural language description into contact fields.
 * Example: "Met Sarah Chen at AI Summit, she's a PM at Notion, interested in agent tooling"
 */
export function parseContactDescription(description: string): CreateContactInput {
  const result: CreateContactInput = {
    name: '',
    relationship_strength: 'new' as RelationshipStrength,
  };

  // Extract name - usually first capitalized words
  const nameMatch = description.match(/(?:Met |met |with |With )?([A-Z][a-z]+ [A-Z][a-z]+)/);
  if (nameMatch) {
    result.name = nameMatch[1];
  }

  // Extract company - look for "at [Company]" or "from [Company]"
  const companyMatch = description.match(/(?:at|from|with|@)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/i);
  if (companyMatch) {
    result.company = companyMatch[1];
  }

  // Extract role - look for common titles
  const rolePatterns = [
    /(?:is a|she's a|he's a|they're a|as a)\s+([A-Za-z\s]+?)(?:\s+at|\s+from|,|\.)/i,
    /(CEO|CTO|CFO|COO|VP|Director|Manager|Engineer|Developer|Designer|PM|Product Manager|Founder|Co-founder)/i,
  ];
  for (const pattern of rolePatterns) {
    const match = description.match(pattern);
    if (match) {
      result.role = match[1].trim();
      break;
    }
  }

  // Extract email if present
  const emailMatch = description.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailMatch) {
    result.email = emailMatch[1];
  }

  // Extract event/location for how_we_met
  const eventMatch = description.match(/(?:at|during)\s+(?:the\s+)?([A-Z][a-zA-Z\s]+(?:Summit|Conference|Event|Meetup|Party|Dinner|Call|Meeting))/i);
  if (eventMatch) {
    result.how_we_met = eventMatch[1];
  }

  // Extract LinkedIn URL
  const linkedinMatch = description.match(/(linkedin\.com\/in\/[a-zA-Z0-9-]+)/i);
  if (linkedinMatch) {
    result.linkedin_url = `https://${linkedinMatch[1]}`;
  }

  // Extract Twitter handle
  const twitterMatch = description.match(/@([a-zA-Z0-9_]+)/);
  if (twitterMatch && (!description.includes('@') || !description.includes('.com'))) {
    result.twitter_handle = twitterMatch[1];
  }

  // Extract tags from keywords
  const tagKeywords: Record<string, string> = {
    'investor': 'Investor',
    'investing': 'Investor',
    'vc': 'Investor',
    'founder': 'Founder',
    'co-founder': 'Founder',
    'engineer': 'Engineer',
    'developer': 'Engineer',
    'designer': 'Designer',
    'partner': 'Partner',
    'potential partner': 'Potential Partner',
    'friend': 'Friend',
    'colleague': 'Colleague',
  };

  const tags: string[] = [];
  const lowerDesc = description.toLowerCase();
  for (const [keyword, tag] of Object.entries(tagKeywords)) {
    if (lowerDesc.includes(keyword) && !tags.includes(tag)) {
      tags.push(tag);
    }
  }
  if (tags.length > 0) {
    result.tags = tags;
  }

  // Store original description as context notes
  result.context_notes = description;

  // Set met_date to today if "met" is in description
  if (lowerDesc.includes('met') || lowerDesc.includes('meeting')) {
    result.met_date = new Date().toISOString().split('T')[0];
  }

  return result;
}

/**
 * Extract follow-up commitments from interaction text.
 * Example: "I'll send them the deck" -> ["Send them the deck"]
 */
export function extractFollowUps(text: string): string[] {
  const followUps: string[] = [];

  const patterns = [
    /I(?:'ll| will)\s+(.+?)(?:\.|,|$)/gi,
    /(?:need to|should|must)\s+(.+?)(?:\.|,|$)/gi,
    /(?:follow up|follow-up)\s+(?:on|about|with)\s+(.+?)(?:\.|,|$)/gi,
    /(?:promised|agreed)\s+to\s+(.+?)(?:\.|,|$)/gi,
    /(?:schedule|set up)\s+(.+?)(?:\.|,|$)/gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const commitment = match[1].trim();
      if (commitment.length > 5 && commitment.length < 200) {
        // Capitalize first letter
        followUps.push(commitment.charAt(0).toUpperCase() + commitment.slice(1));
      }
    }
  }

  return [...new Set(followUps)]; // Remove duplicates
}
