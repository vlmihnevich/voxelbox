declare module "voxelbox:manual" {
  export type Paragraph = { title: string; id: string; html: string; text: string };
  export type Chapter = {
    slug: string;
    section: string;
    title: string;
    lead: string;
    minutes: number;
    paragraphs: Paragraph[];
    recipe: boolean;
  };
  export const chapters: Chapter[];
  export const media: Readonly<Partial<Record<string, string>>>;
  export const originals: Readonly<Partial<Record<string, string>>>;
  export const layout: string;
}
