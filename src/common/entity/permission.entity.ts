import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  PERMISSION_CODE_MAX_LENGTH,
  PERMISSION_NAME_MAX_LENGTH,
} from '../constant/rbac.constant.js';
import { Role } from './role.entity.js';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: PERMISSION_CODE_MAX_LENGTH, unique: true })
  code: string;

  @Column({ type: 'varchar', length: PERMISSION_NAME_MAX_LENGTH })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
