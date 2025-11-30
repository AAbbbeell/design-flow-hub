-- Enhance feedback table with categories, priorities, and replies
ALTER TABLE feedback 
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS stage TEXT,
  ADD COLUMN IF NOT EXISTS admin_response TEXT,
  ADD COLUMN IF NOT EXISTS responded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS responded_by UUID REFERENCES auth.users(id);

-- Add comment for documentation
COMMENT ON COLUMN feedback.category IS 'bug, feature, design, general';
COMMENT ON COLUMN feedback.priority IS 'low, medium, high, critical';
COMMENT ON COLUMN feedback.status IS 'pending, reviewed, implemented';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_feedback_project_status ON feedback(project_id, status);
CREATE INDEX IF NOT EXISTS idx_feedback_category ON feedback(category);
CREATE INDEX IF NOT EXISTS idx_feedback_priority ON feedback(priority);
