export type PlayEvent = { type: string } & Record<string, unknown>;
export type PlayLogger = (event: PlayEvent) => void;
