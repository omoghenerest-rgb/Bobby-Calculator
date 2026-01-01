
export type Operation = '+' | '-' | '*' | '/' | '%' | '^' | 'sin' | 'cos' | 'tan' | 'log' | 'ln' | 'sqrt' | null;

export interface CalculationResult {
  expression: string;
  result: string;
  timestamp: number;
}

export interface AIExplanation {
  explanation: string;
  steps: string[];
  properties: string[];
  context?: string;
}
