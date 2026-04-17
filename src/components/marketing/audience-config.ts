export interface AudienceConfig {
  tags: string[];
  recencyMin: string;
  recencyMax: string;
  frequencyMin: string;
  frequencyMax: string;
  monetaryMin: string;
  monetaryMax: string;
}

export const defaultAudienceConfig: AudienceConfig = {
  tags: [],
  recencyMin: "",
  recencyMax: "",
  frequencyMin: "",
  frequencyMax: "",
  monetaryMin: "",
  monetaryMax: "",
};

function num(v: string): number | null {
  return v ? Number(v) : null;
}

export function parseAudienceConfig(a: AudienceConfig) {
  return {
    audienceTags: a.tags,
    recencyMin: num(a.recencyMin),
    recencyMax: num(a.recencyMax),
    frequencyMin: num(a.frequencyMin),
    frequencyMax: num(a.frequencyMax),
    monetaryMin: num(a.monetaryMin),
    monetaryMax: num(a.monetaryMax),
  };
}
