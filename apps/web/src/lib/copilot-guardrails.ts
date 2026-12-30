/**
 * PropSphere AI Copilot — Input & Output PII Guardrails (AI-07).
 * Blocks or redacts sensitive personal information before any query reaches
 * an LLM/sidecar and before any response is returned to the user.
 */

export interface GuardrailCheckResult {
  blocked: boolean;
  categories: string[];
  sanitizedText: string;
}

const PII_RULES: Array<{ category: string; regex: RegExp; placeholder: string }> = [
  {
    category: "Aadhaar Number",
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    placeholder: "[REDACTED_AADHAAR]",
  },
  {
    category: "PAN Number",
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
    placeholder: "[REDACTED_PAN]",
  },
  {
    category: "Payment Card Number",
    regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b|\b\d{13,19}\b/g,
    placeholder: "[REDACTED_CARD]",
  },
  {
    category: "Email Address",
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
    placeholder: "[REDACTED_EMAIL]",
  },
  {
    category: "Phone Number",
    regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b|\+\d{1,3}[\s-]?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g,
    placeholder: "[REDACTED_PHONE]",
  },
  {
    category: "Personal Identity Disclosure",
    regex: /\b(?:my\s+name\s+is|i\s+am\s+called|full\s+name\s*:|passport\s*(?:no|number)?\s*:?|bank\s+account\s*(?:no|number)?\s*:?)\s+[A-Za-z0-9][A-Za-z0-9\s.-]{1,40}/gi,
    placeholder: "[REDACTED_PERSONAL_INFO]",
  },
  {
    category: "US SSN",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    placeholder: "[REDACTED_SSN]",
  },
];

/**
 * Inspects user input for PII. If detected, blocks forwarding to prevent data leakage.
 */
export function checkInputPii(input: string): GuardrailCheckResult {
  const categories = new Set<string>();
  let sanitizedText = input;

  for (const rule of PII_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(input)) {
      categories.add(rule.category);
      rule.regex.lastIndex = 0;
      sanitizedText = sanitizedText.replace(rule.regex, rule.placeholder);
    }
  }

  return {
    blocked: categories.size > 0,
    categories: Array.from(categories),
    sanitizedText,
  };
}

/**
 * Redacts any accidental PII from outgoing assistant/LLM text before returning to the browser.
 */
export function redactOutputPii(output: string): string {
  let cleaned = output;
  for (const rule of PII_RULES) {
    rule.regex.lastIndex = 0;
    cleaned = cleaned.replace(rule.regex, rule.placeholder);
  }
  return cleaned;
}
