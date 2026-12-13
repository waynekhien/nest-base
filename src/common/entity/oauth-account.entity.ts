import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import {
  OAUTH_PROVIDER_ACCOUNT_ID_MAX_LENGTH,
  OAUTH_PROVIDER_EMAIL_MAX_LENGTH,
} from '../constant/oauth.constant.js';
import { OAuthProvider } from '../enum/oauth-provider.enum.js';
import { User } from './user.entity.js';

@Entity('oauth_accounts')
@Unique('UQ_oauth_accounts_provider_account', [
  'provider',
  'providerAccountId',
])
@Unique('UQ_oauth_accounts_user_provider', ['userId', 'provider'])
export class OAuthAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.oauthAccounts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({
    type: 'enum',
    enum: OAuthProvider,
    enumName: 'oauth_accounts_provider_enum',
  })
  provider: OAuthProvider;

  @Column({
    type: 'varchar',
    length: OAUTH_PROVIDER_ACCOUNT_ID_MAX_LENGTH,
  })
  providerAccountId: string;

  @Column({
    type: 'varchar',
    length: OAUTH_PROVIDER_EMAIL_MAX_LENGTH,
    nullable: true,
  })
  providerEmail: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
