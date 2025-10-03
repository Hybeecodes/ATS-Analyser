import { AnalyseResumeResponseDto } from "src/analysis/dtos/analyse-resume-response.dto";

export type Analysis = Omit<AnalyseResumeResponseDto, 'analysisId'>;