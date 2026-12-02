import { IsUUID } from "class-validator";

export class ChangeVoteDto {
  @IsUUID()
  personId: string;
}