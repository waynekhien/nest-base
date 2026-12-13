import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { SHA256_HASH_LENGTH } from '../constant/auth.constant.js';
import { OAuthProvider } from '../enum/oauth-provider.enum.js';
import { User } from './user.entity.js';

@Entity('oauth_exchange_codes')
export class OAuthExchangeCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({
    type: 'enum',
    enum: OAuthProvider,
    enumName: 'oauth_accounts_provider_enum',
  })
  provider: OAuthProvider;

  @Column({ type: 'varchar', length: SHA256_HASH_LENGTH, unique: true })
  codeHash: string;

  @Index()
  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
