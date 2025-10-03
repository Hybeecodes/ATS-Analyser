import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class ResumeFileValidatorPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    // only allow pdf and docx files
    if (value.mimetype !== 'application/pdf' && value.mimetype !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      throw new BadRequestException('Invalid file type, only pdf and docx files are allowed');
    }
    // only allow files less than 10MB
    if (value.size > 10 * 1024 * 1024) {
      throw new BadRequestException('File size must be less than 10MB');
    }
    return value;
  }
}
