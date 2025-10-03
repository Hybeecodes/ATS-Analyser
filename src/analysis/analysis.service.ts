import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { AnalyseResumeRequestDto } from './dtos/analyse-resume-request.dto';
import pdfParse from 'pdf-parse';
import { OpenAI } from 'openai';
import { ConfigService } from '@nestjs/config';
import { AnalyseResumeResponseDto } from './dtos/analyse-resume-response.dto';
import { readFile, writeFile } from 'fs/promises';
import { ResumeAnalysisRepository } from './repositories/resume-analysis.repository';
import PDFDocument from 'pdfkit';
import { createWriteStream } from 'fs';

@Injectable()
export class AnalysisService {
    private readonly logger = new Logger(AnalysisService.name);
    private readonly openai: OpenAI;
    constructor(
        private readonly resumeAnalysisRepository: ResumeAnalysisRepository,
        private readonly configService: ConfigService,
    ) {
        this.openai = new OpenAI({
            apiKey: this.configService.getOrThrow('OPENAI_API_KEY')
        });
    }

    async analyse(file: Express.Multer.File, payload: AnalyseResumeRequestDto): Promise<AnalyseResumeResponseDto> {
        console.log(JSON.stringify(file, null, 2));
        this.logger.log('Analysing resume');
        const text = await this.extractTextFromFile(file);
        const { jobDescription } = payload;
        const resumeSlug = file.filename.replace(/\s+/g, '-').trim();
        const resumeAnalysis = await this.resumeAnalysisRepository.findByResumeSlug(resumeSlug);
        if (resumeAnalysis) {
            return new AnalyseResumeResponseDto(resumeAnalysis);
        } else {
            this.logger.log('Resume analysis not found, creating new analysis');
        }

        this.logger.log('Extracting text from file');
        const systemPrompt = `You are an expert ATS (Applicant Tracking System) resume analyzer and career consultant. Your task is to analyze a resume against a specific job description and provide comprehensive feedback.

        ANALYSIS FRAMEWORK:
        1. Extract key requirements from the job description (skills, experience, education, qualifications)
        2. Evaluate how well the resume matches these requirements
        3. Assess ATS compatibility and formatting
        4. Identify strengths, weaknesses, and improvement opportunities
        5. Provide actionable recommendations
        
        OUTPUT FORMAT:
        You must respond with a valid JSON object matching this exact structure:
        
        {
          "overallScore": number (0-100),
          "overallGrade": string ("Excellent" | "Good" | "Fair" | "Poor"),
          "summary": string (2-3 sentence overview),
          "skillMatches": [
            {
              "skill": string,
              "present": boolean,
              "relevanceScore": number (0-100)
            }
          ],
          "sectionAnalysis": [
            {
              "sectionName": string,
              "score": number (0-100),
              "feedback": string
            }
          ],
          "missingKeywords": string[],
          "suggestions": string[],
          "experienceMatch": number (0-100),
          "educationMatch": number (0-100),
          "atsCompatibility": string ("High" | "Medium" | "Low"),
          "redFlags": string[],
          "strengths": string[]
        }
        
        SCORING CRITERIA:
        - Overall Score: Weighted average considering skills (40%), experience (30%), education (20%), and ATS compatibility (10%)
        - Skill Matches: Extract 8-12 most important skills from JD, score relevance and presence
        - Section Analysis: Evaluate Contact Info, Summary/Objective, Experience, Education, Skills, Certifications
        - Experience Match: Years of experience, industry relevance, role progression
        - Education Match: Degree level, field relevance, institution quality
        - ATS Compatibility: Format, keywords, structure, file type considerations
        
        ANALYSIS GUIDELINES:
        - Be objective and constructive in feedback
        - Focus on quantifiable metrics where possible
        - Highlight both strengths and areas for improvement
        - Provide specific, actionable suggestions
        - Consider industry standards and best practices
        - Flag any potential red flags or concerns
        
        IMPORTANT: Respond ONLY with the JSON object. No additional text, explanations, or formatting outside the JSON structure.`;
        
            const userPrompt = `Please analyze the following resume against this job description:
        
        JOB DESCRIPTION:
        ${jobDescription}
        
        RESUME CONTENT:
        ${text}
        
        Provide a comprehensive analysis following the specified JSON format.`;
        

        try {
            this.logger.log('Sending request to OpenAI');
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    {"role": "system", "content": systemPrompt},
                    {"role": "user", "content": userPrompt}
                ],
                temperature: 0.3,
                max_tokens: 10000,
                response_format: { type: 'json_object' }
            });

            const content = response.choices[0].message.content;
            if (typeof content !== 'string') {
                this.logger.error('OpenAI response content is null or not a string');
                throw new InternalServerErrorException('Failed to analyse resume');
            }
            const result = JSON.parse(content);
            const resumeAnalysis =await this.resumeAnalysisRepository.create({
                createdAt: new Date(),
                updatedAt: new Date(),
                filePath: file.path,
                analysis: {
                    overallGrade: result.overallGrade,
                    overallScore: result.overallScore,
                    skillMatches: result.skillMatches,
                    sectionAnalysis: result.sectionAnalysis,
                    missingKeywords: result.missingKeywords,
                    suggestions: result.suggestions,
                    experienceMatch: result.experienceMatch,
                    educationMatch: result.educationMatch,
                    atsCompatibility: result.atsCompatibility,
                    redFlags: result.redFlags,
                    strengths: result.strengths
                },
                jobDescription: jobDescription,
                resumeSlug: file.filename.replace(/\s+/g, '-').trim()
            });
            const responseDto = new AnalyseResumeResponseDto(resumeAnalysis);
            
            return responseDto;
        } catch (error) {
            this.logger.error(error);
            throw new InternalServerErrorException('Failed to analyse resume');
        }
    }

    async getAnalysis(analysisId: string): Promise<AnalyseResumeResponseDto> {
        const resumeAnalysis = await this.resumeAnalysisRepository.findByAnalysisId(analysisId);
        if (!resumeAnalysis) {
            throw new NotFoundException('Analysis not found');
        }
        return new AnalyseResumeResponseDto(resumeAnalysis);
    }

    async generateImprovedResume(analysisId: string): Promise<string> {
        const resumeAnalysis = await this.resumeAnalysisRepository.findByAnalysisId(analysisId);
        if (!resumeAnalysis) {
            throw new NotFoundException('Analysis not found');
        }
        const file = await readFile(resumeAnalysis.filePath);
        const pdf = await pdfParse(file);
        // call openai to generate an improved resume using the analysis data and the resume text
        const systemPrompt = `You are an expert ATS (Applicant Tracking System) resume analyzer and career consultant. Your task is to analyze a resume against a specific job description and provide comprehensive feedback.
        `;
        const userPrompt = `Please generate an improved resume using the following analysis data and the resume text:
        ANALYSIS DATA:
        ${JSON.stringify(resumeAnalysis.analysis)}
        RESUME TEXT:
        ${pdf.text}`;
        const response = await this.openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
            temperature: 0.3,
        });
        const improvedResume = response.choices[0].message.content;
        if (!improvedResume) {
            throw new InternalServerErrorException('Failed to generate improved resume');
        }
        // save improved resume to storage as pdf
        const improvedResumeFilePath = `${resumeAnalysis.filePath.replace('.pdf', '')}-improved.pdf`;
        const doc = new PDFDocument();
        const stream = createWriteStream(improvedResumeFilePath);
        doc.pipe(stream);
        doc.text(improvedResume);
        doc.end();
        
    return improvedResumeFilePath;
    }

    private async extractTextFromFile(file: Express.Multer.File) {
       const buffer = await readFile(file.path);
       const pdf = await pdfParse(buffer);
       return pdf.text;
    }
}
