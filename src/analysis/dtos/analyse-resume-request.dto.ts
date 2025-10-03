import { IsString } from "class-validator";

import { IsNotEmpty } from "class-validator";

export class AnalyseResumeRequestDto {
    @IsNotEmpty()
    @IsString()
    jobDescription: string;
}