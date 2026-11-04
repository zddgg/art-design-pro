/**
 * 锁屏密码加解密工具（替代已停更的 crypto-js）
 *
 * 算法方案：
 * - 使用 PBKDF2(HMAC-SHA256) 从环境变量密钥派生 AES-256-GCM 密钥
 * - 每次加密使用随机 salt + iv，保证相同明文产生不同密文
 * - 密文格式：`artv2:<salt-hex><iv-hex><ciphertext-hex>`，带前缀方便后续演进
 *
 * 同步 API，与原 crypto-js 用法对齐，调用方无需改为 async。
 */
import { gcm } from '@noble/ciphers/aes.js'
import { pbkdf2 } from '@noble/hashes/pbkdf2.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, hexToBytes, randomBytes, utf8ToBytes } from '@noble/hashes/utils.js'

/** 新版密文前缀 */
const PREFIX = 'artv2:'

/** PBKDF2 迭代次数 */
const ITERATIONS = 50_000

/** salt 长度（字节） */
const SALT_LENGTH = 16

/** GCM nonce 长度（字节） */
const IV_LENGTH = 12

/** 从口令派生 32 字节 AES 密钥 */
function deriveKey(secret: string, salt: Uint8Array): Uint8Array {
  return pbkdf2(sha256, utf8ToBytes(secret), salt, { c: ITERATIONS, dkLen: 32 })
}

/**
 * 加密锁屏密码
 * @param plain 明文密码
 * @param secret 环境变量中的加密密钥
 * @returns 带前缀的密文字符串
 */
export function encryptLockPassword(plain: string, secret: string): string {
  const salt = randomBytes(SALT_LENGTH)
  const iv = randomBytes(IV_LENGTH)
  const key = deriveKey(secret, salt)
  const ciphertext = gcm(key, iv).encrypt(utf8ToBytes(plain))
  return PREFIX + bytesToHex(salt) + bytesToHex(iv) + bytesToHex(ciphertext)
}

/**
 * 解密锁屏密码
 * @param encoded 密文字符串
 * @param secret 环境变量中的加密密钥
 * @returns 解密后的明文，密文无效（格式错误或已篡改）时返回 null
 */
export function decryptLockPassword(encoded: string, secret: string): string | null {
  try {
    if (!encoded.startsWith(PREFIX)) return null

    const bytes = hexToBytes(encoded.slice(PREFIX.length))
    const key = deriveKey(secret, bytes.slice(0, SALT_LENGTH))
    const plain = gcm(key, bytes.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH)).decrypt(
      bytes.slice(SALT_LENGTH + IV_LENGTH)
    )
    return new TextDecoder().decode(plain)
  } catch {
    return null
  }
}
