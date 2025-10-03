import { Logger } from "@nestjs/common";
import { ResumeAnalysis } from "src/models/resume-analysis.model";
import { v4 as uuidv4 } from 'uuid';

export class ResumeAnalysisRepository {
    private readonly logger = new Logger(ResumeAnalysisRepository.name);
    private readonly resumeAnalyses: ResumeAnalysis[] = [];

    constructor() {
        this.resumeAnalyses = [];
        this.logger.log('ResumeAnalysisRepository initialized');
    }

    async create(resumeAnalysis: ResumeAnalysis): Promise<ResumeAnalysis> {
        resumeAnalysis.id = uuidv4();
        this.resumeAnalyses.push(resumeAnalysis);
        return resumeAnalysis;
    }

    async findByResumeSlug(resumeSlug: string): Promise<ResumeAnalysis | undefined> {
        return this.resumeAnalyses.find(resumeAnalysis => resumeAnalysis.resumeSlug === resumeSlug);
    }

    async findByAnalysisId(analysisId: string): Promise<ResumeAnalysis | undefined> {
        return this.resumeAnalyses.find(resumeAnalysis => resumeAnalysis.id === analysisId);
    }
}