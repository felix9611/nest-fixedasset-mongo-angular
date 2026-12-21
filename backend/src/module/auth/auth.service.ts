import { Injectable, UnauthorizedException } from '@nestjs/common'
import { SysUserService } from '../sys-user/sysUser.service'
import { JwtService } from '@nestjs/jwt'
import { verifyPassword } from '../../tool/password-tools'
import { InvalidApiAddress } from './auth.dto'
import { env } from 'process'
import { isIP } from 'net'
import { BlacklsitService } from '../blacklist/blacklist.service'

@Injectable()
export class AuthService {
    constructor(
        private usersService: SysUserService,
        private blacklistService: BlacklsitService,
        private jwtService: JwtService
    ) {}

  async signIn(
    username: string,
    password: string,
    ipAddress: string,
    ray: string
  ): Promise<any> {
    const ip = typeof ipAddress === 'string'? ipAddress.trim(): ''

    let banIP: boolean = false
    const banIPcount: number = await this.blacklistService.blacklistLength()

    if (banIPcount > 0) {
      banIP = await this.blacklistService.isBlocked(ip)
    }

    // Validate IP address and Ray ID
    if (!ip || !isIP(ip) || banIP || (process.env.PROD === 'YES' ? !ray?.trim() : ray)) {
      await this.usersService.saveLoginRecord(username, ip, 'Failed', ray)

      throw new UnauthorizedException(
        'Not allowed to login!'
      )
    }

    const user = await this.usersService.findOneUserAllData(username)

    const { valid, needsRehash } = await verifyPassword(password, user?.password ?? '')
    if (!user || !valid) {
      await this.usersService.saveLoginRecord(username, ip, 'Failed', ray)
      throw new UnauthorizedException('Not allowed to login!')
    }
    if (needsRehash) {
      await this.usersService.updatePassword(user.username, password)
    }

    const payload = {
      sub: user._id,
      username: user.username,
      departmentIds: user.deptIds,
      placeIds: user.placeIds,
      deptIds: user.deptIds,
      roles: user.roles,
      superAdmin: user.superAdmin,
      manager: user.manager
    }

    const accessToken = await this.jwtService.signAsync(
      payload,
      {
        secret: env.JWT_SECRET,
        issuer: env.JWT_ISSUER
      }
    )

    await this.usersService.saveLoginRecord(username, ip, 'Success', ray)

    return { accessToken }
  }

  async verifyToken(token: string) {
    const [type, tokenString] = token.split(' ') ?? []
    if (type === 'Bearer') {
      try {
        const decoded = await this.jwtService.verifyAsync(tokenString, {
          secret: env.JWT_SECRET,
          issuer: env.JWT_ISSUER
        })

        const user = await this.usersService.findOneUserAllData(decoded.username)

        if (!user) {
          throw new UnauthorizedException('Invalid access')
        } else {
          return {
            status: true
          }
        }
      } catch (error) {
        throw new UnauthorizedException('Invalid or expired token')
      }
    } else {
      return {
        msg: 'Invalid token!'
      }
    }
  }
}
