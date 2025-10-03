import { ResumeAnalysis } from "src/models/resume-analysis.model";

export class SkillMatch {
    skill: string;

    present: boolean;

    relevanceScore: number; // 0-100
}

export class SectionAnalysis {
    sectionName: string; // e.g., "Experience", "Education", "Skills"

    score: number; // 0-100

    feedback?: string;
}

export class AnalyseResumeResponseDto {
    analysisId: string;

    overallScore: number; // 0-100 overall ATS compatibility score

    overallGrade: string; // e.g., "Excellent", "Good", "Fair", "Poor"

    summary?: string; // Brief summary of the analysis

    skillMatches: SkillMatch[]; // Skills from JD vs resume

    sectionAnalysis: SectionAnalysis[]; // Analysis of different resume sections

    missingKeywords?: string[]; // Important keywords from JD not found in resume

    suggestions?: string[]; // Actionable improvement suggestions

    experienceMatch?: number; // How well experience aligns (0-100)

    educationMatch?: number; // How well education aligns (0-100)

    atsCompatibility?: string; // "High", "Medium", "Low"

    redFlags?: string[]; // Potential issues or concerns

    strengths?: string[]; // Resume strengths

    constructor(resumeAnalysis: ResumeAnalysis) {
        this.analysisId = String(resumeAnalysis.id);
        this.overallScore = resumeAnalysis.analysis.overallScore;
        this.overallGrade = resumeAnalysis.analysis.overallGrade;
        this.summary = resumeAnalysis.analysis.summary;
        this.skillMatches = resumeAnalysis.analysis.skillMatches;
        this.sectionAnalysis = resumeAnalysis.analysis.sectionAnalysis;
        this.missingKeywords = resumeAnalysis.analysis.missingKeywords;
        this.suggestions = resumeAnalysis.analysis.suggestions;
        this.experienceMatch = resumeAnalysis.analysis.experienceMatch;
        this.educationMatch = resumeAnalysis.analysis.educationMatch;
        this.atsCompatibility = resumeAnalysis.analysis.atsCompatibility;
        this.redFlags = resumeAnalysis.analysis.redFlags;
        this.strengths = resumeAnalysis.analysis.strengths;
    }
}