import { IsUUID } from "class-validator";

export class CreateVoteDto {
  @IsUUID()
  categoryId: string;

  @IsUUID()
  personId: string;
}