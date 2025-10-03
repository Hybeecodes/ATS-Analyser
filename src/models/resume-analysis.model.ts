import { Analysis } from "./analysis.model";

export class ResumeAnalysis {
    id?: string;
    resumeSlug: string; // unique identifier for the resume
    filePath: string;
    jobDescription: string;
    analysis: Analysis;
    createdAt: Date;
    updatedAt: Date;
}