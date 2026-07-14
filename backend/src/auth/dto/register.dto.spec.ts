import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

describe('RegisterDto', () => {
  it('normalizes email while keeping a valid password unchanged', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: '  New.User@Example.COM  ',
      name: '小明',
      password: 'Secure123',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.email).toBe('new.user@example.com');
    expect(dto.password).toBe('Secure123');
  });

  it('rejects invalid usernames, email, and password formats', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'not-an-email',
      name: 'a',
      password: 'password only',
    });
    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['email', 'name', 'password']),
    );
  });

  it('does not trim passwords before validation', async () => {
    const password = ' Secure123 ';
    const dto = plainToInstance(RegisterDto, {
      email: 'valid@example.com',
      name: '小明',
      password,
    });
    const errors = await validate(dto);

    expect(dto.password).toBe(password);
    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });
});
