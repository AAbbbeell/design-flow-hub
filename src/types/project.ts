export interface TimelinePhase {
  stage: string;
  status: "completed" | "active" | "upcoming";
  date: string;
}

export interface Project {
  id: string;
  title: string;
  client_name: string | null;
  description: string | null;
  due_date: string | null;
  status: string;
  share_password: string | null;
  contract_url: string | null;
  deliverables: string[] | null;
  timeline: TimelinePhase[] | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  sender: string;
  senderType: "admin" | "client";
  content: string;
  timestamp: string;
  created_at: string;
  sender_id: string | null;
  profile?: {
    id: string;
    full_name: string | null;
    email: string | null;
  };
}

export interface Feedback {
  id: string;
  project_id: string;
  client_id: string | null;
  content: string;
  category: string | null;
  priority: string | null;
  stage: string | null;
  status: string;
  admin_response: string | null;
  responded_at: string | null;
  responded_by: string | null;
  created_at: string;
  updated_at: string;
  client_name?: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  name: string;
  file_url: string;
  file_type: string;
  size_bytes: number;
  uploaded_by: string | null;
  created_at: string;
}
