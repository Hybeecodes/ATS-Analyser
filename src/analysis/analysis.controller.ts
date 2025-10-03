import { Body, Controller, Param, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import type { Response } from 'express';
import { AnalysisService } from './analysis.service';
import { AnalyseResumeRequestDto } from './dtos/analyse-resume-request.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResumeFileValidatorPipe } from 'src/pipes/resume-file-validator/resume-file-validator.pipe';
import { AnalyseResumeResponseDto } from './dtos/analyse-resume-response.dto';

@Controller('analysis')
export class AnalysisController {
    constructor(private readonly analysisService: AnalysisService) {}

    @Post()
    @UseInterceptors(FileInterceptor('resume'))
    analyseResume(
        @Body() analyseResumeRequestDto: AnalyseResumeRequestDto,
        @UploadedFile(ResumeFileValidatorPipe) file: Express.Multer.File): Promise<AnalyseResumeResponseDto> {
        return this.analysisService.analyse(file, analyseResumeRequestDto);
    }

    @Post(':analysisId/generate')
    async generateImprovedResume(
        @Res() res: Response,
        @Param('analysisId') analysisId: string): Promise<void> {
        const improvedResume = await this.analysisService.generateImprovedResume(analysisId);
        res.download(improvedResume);
    }
}
