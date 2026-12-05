export interface BlackListCreateDto {
    ipAddress: string
    userAgent: string
    reason: string
    asn: string
    networkProvider: string
    evidenceRef: string
    location: string
    remark?: string
}