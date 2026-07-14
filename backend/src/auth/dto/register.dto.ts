import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, Matches } from 'class-validator';

export class RegisterDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  email!: string;

  @IsString({ message: '密码必须是文本' })
  @Length(8, 64, { message: '密码长度需为8-64个字符' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)\S+$/, {
    message: '密码必须包含字母和数字，且不能包含空格',
  })
  password!: string;

  @IsString({ message: '用户名必须是文本' })
  @Length(2, 30, { message: '用户名长度需为2-30个字符' })
  @Matches(/\S/, { message: '用户名不能为空' })
  name!: string;
}
