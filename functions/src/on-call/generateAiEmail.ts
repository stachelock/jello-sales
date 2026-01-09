import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { ChatOpenAI } from '@langchain/openai';

interface GenerateEmailRequest {
  organizationId: string;
  organizationName: string;
  organizationType?: string;
  contactName?: string;
  senderName?: string;
  senderTitle?: string;
  templateId?: string;
  customPrompt?: string;
}

interface GenerateEmailResponse {
  subject: string;
  body: string;
}

/**
 * Generate a personalized sales email using AI
 */
export const salesGenerateAiEmail = onCall<GenerateEmailRequest>(
  {
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 60,
  },
  async (request): Promise<GenerateEmailResponse> => {
    // Validate authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated');
    }

    const {
      organizationName,
      organizationType,
      contactName,
      senderName,
      senderTitle,
      customPrompt
    } = request.data;

    if (!organizationName) {
      throw new HttpsError('invalid-argument', 'Organization name is required');
    }

    // Get OpenAI API key from environment
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('[generateAiEmail] Missing OPENAI_API_KEY');
      throw new HttpsError('internal', 'AI service not configured');
    }

    try {
      const llm = new ChatOpenAI({
        modelName: 'gpt-4-turbo-preview',
        temperature: 0.7,
        openAIApiKey: apiKey
      });

      const contactFirstName = contactName?.split(' ')[0] || 'there';
      const orgTypeContext = organizationType 
        ? `${organizationName} is a ${organizationType} organization.` 
        : '';

      const prompt = customPrompt || `Write a professional sales outreach email for Shirly, a member management platform.

TARGET ORGANIZATION:
- Name: ${organizationName}
${orgTypeContext}
- Contact: ${contactName || 'Decision maker'}

SENDER:
- Name: ${senderName || 'Sales Representative'}
- Title: ${senderTitle || 'at Shirly'}

SHIRLY FEATURES TO HIGHLIGHT (choose 2-3 most relevant):
- Password-free login for members
- Customizable member directories
- Event management and RSVP tracking
- Group/chapter management
- Beautiful, mobile-friendly member portal
- Easy member communication tools

REQUIREMENTS:
1. Subject line should be compelling and personalized
2. Opening should be warm but professional
3. Briefly mention 2-3 relevant features
4. Include a clear call-to-action (15-minute demo)
5. Keep it under 150 words
6. Don't include the signature (it will be added automatically)
7. Use {{contactFirstName}} for the greeting

OUTPUT FORMAT:
Subject: [subject line here]

[email body here]`;

      const response = await llm.invoke(prompt);
      const content = typeof response.content === 'string' 
        ? response.content 
        : JSON.stringify(response.content);

      // Parse subject and body from response
      const lines = content.split('\n');
      let subject = '';
      let body = '';

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.toLowerCase().startsWith('subject:')) {
          subject = line.substring(8).trim();
        } else if (subject && line) {
          body = lines.slice(i).join('\n').trim();
          break;
        }
      }

      // Fallback if parsing fails
      if (!subject) {
        subject = `Empower ${organizationName} with Shirly`;
      }
      if (!body) {
        body = content;
      }

      // Replace placeholder with actual name
      body = body.replace(/\{\{contactFirstName\}\}/g, contactFirstName);

      console.log('[generateAiEmail] Generated email for:', organizationName);

      return { subject, body };
    } catch (error: any) {
      console.error('[generateAiEmail] Error:', error);
      throw new HttpsError('internal', 'Failed to generate email');
    }
  }
);

