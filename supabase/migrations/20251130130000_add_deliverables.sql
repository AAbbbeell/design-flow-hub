-- Add deliverables column to projects table
-- This stores an array of deliverable items for each project

ALTER TABLE projects ADD COLUMN IF NOT EXISTS deliverables TEXT[];
