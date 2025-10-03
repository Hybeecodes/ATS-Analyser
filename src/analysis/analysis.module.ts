import { Module } from '@nestjs/common';
import { AnalysisController } from './analysis.controller';
import { AnalysisService } from './analysis.service';
import { MulterModule } from '@nestjs/platform-express';
import { join } from 'path';
import { diskStorage } from 'multer';
import { ResumeAnalysisRepository } from './repositories/resume-analysis.repository';

@Module({
  imports: [
    MulterModule.register({
    dest: './upload',
    storage: diskStorage({
      destination: join(process.cwd(), 'upload'),
      filename: (req, file, cb) => {
        cb(null, file.originalname);
      },
    }),
  })],
  controllers: [AnalysisController],
  providers: [AnalysisService, ResumeAnalysisRepository]
})
export class AnalysisModule {}
