import type { TextAnnotation } from "@/lib/pdf/annotations";

export type SharedDocument = {
  id: string;
  owner_id: string;
  title: string;
  storage_path: string;
  annotations: TextAnnotation[];
  created_at: string;
  updated_at: string;
};

export type SharedComment = {
  id: string;
  document_id: string;
  author_id: string;
  page_number: number | null;
  body: string;
  created_at: string;
};

export type Collaborator = { user_id: string; role: "editor" | "commenter" | "viewer"; added_at: string };
