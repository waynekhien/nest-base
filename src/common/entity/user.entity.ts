import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  BCRYPT_HASH_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  INITIAL_TOKEN_VERSION,
  NAME_MAX_LENGTH,
  PHONE_MAX_LENGTH,
} from '../constant/user.constant.js';
import { UserGender } from '../enum/user-gender.enum.js';
import { OAuthAccount } from './oauth-account.entity.js';
import { Role } from './role.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: EMAIL_MAX_LENGTH, unique: true })
  email: string;

  @Column({ type: 'varchar', length: NAME_MAX_LENGTH })
  name: string;

  @Column({
    type: 'varchar',
    length: BCRYPT_HASH_LENGTH,
    nullable: true,
    select: false,
  })
  password: string | null;

  @Column({
    type: 'boolean',
    insert: false,
    update: false,
    generatedType: 'STORED',
    asExpression: '"password" IS NOT NULL',
  })
  readonly hasPassword: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  emailVerifiedAt: Date | null;

  @Column({
    type: 'varchar',
    length: DESCRIPTION_MAX_LENGTH,
    nullable: true,
  })
  description: string | null;

  @Column({
    type: 'enum',
    enum: UserGender,
    enumName: 'users_gender_enum',
    nullable: true,
  })
  gender: UserGender | null;

  @Column({ type: 'varchar', length: PHONE_MAX_LENGTH, nullable: true })
  phone: string | null;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: INITIAL_TOKEN_VERSION })
  tokenVersion: number;

  @ManyToMany(() => Role, (role) => role.users)
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'userId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'roleId', referencedColumnName: 'id' },
  })
  roles: Role[];

  @OneToMany(() => OAuthAccount, (account) => account.user)
  oauthAccounts: OAuthAccount[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
