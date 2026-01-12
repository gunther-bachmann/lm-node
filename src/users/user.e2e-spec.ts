import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { MySqlContainer, StartedMySqlContainer } from '@testcontainers/mysql';
import { User } from '@/typeorm/entities/User';
import { Group } from '@/typeorm/entities/Group';
import { UsersModule } from './users.module';
import { Repository } from 'typeorm';

describe('UserController test e2e', () => {
  let container: StartedMySqlContainer;
  let app: INestApplication;
  let userRepository: Repository<User>;
  let user: User;

  beforeAll(async () => {
    container = await new MySqlContainer('mysql:latest')
      .withRootPassword('test')
      .withDatabase('test_db')
      .start();
    const host = container.getHost();
    const port = container.getPort();

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        UsersModule,
        TypeOrmModule.forRoot({
          type: 'mysql',
          host,
          port,
          username: 'root',
          password: 'test',
          database: 'test_db',
          entities: [User, Group],
          synchronize: true,
        }),
      ],
    }).compile();

    app = module.createNestApplication();
    await app.init();

    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    user = await userRepository.save({
      firstName: 'David',
      lastName: 'Bowie',
      age: 78,
    });
  }, 30000);

  afterAll(async () => {
    await userRepository.remove(user);
    await app.close();
    await container.stop();
  });

  it('/users/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/users')
      .expect(200)
      .expect(
        '[{"id":"1","firstName":"David","lastName":"Bowie","age":78,"groups":[]}]',
      );
  });
});