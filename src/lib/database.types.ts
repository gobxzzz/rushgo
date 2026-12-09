export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          xp: number;
          level: number;
          onboarding_done: boolean;
          age: number | null;
          weight_kg: number | null;
          consent_privacy_at: string | null;
          created_at: string;
        };
      };
    };
  };
};