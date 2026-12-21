import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { RepairRecord } from './repair-record.schema'
import { Model } from 'mongoose'
import { ActionRecordService } from '../action-record/actionRecord.service'
import { CreateRepairRecordDto, ListRepairRecordDto, UpdateRepairRecordDto, UploadRepairRecordDto } from './repair-record.dto'
import { AssetListService } from '../asset-list/asset-list.service'
import { create } from 'domain'
import { AssetList } from '../asset-list/asset-list.schame'

@Injectable()
export class RepairRecordService {
    constructor(
        @InjectModel(RepairRecord.name) private repairRecordModel: Model<RepairRecord>,
        @InjectModel(AssetList.name) private assetListModel: Model<AssetList>,
        private actionRecordService: ActionRecordService,
        private assetListService: AssetListService
    ) {}

    async getOneById(_id: string) {
        const data = await this.repairRecordModel.findOne({ _id}).exec()
        if (data?.status === 0) {
            return {
                error: 'Oooops! This record has been removed!'
            }
        } else {
            return data
        }
    }

    async create(createData: CreateRepairRecordDto) {
        const { assetId, ..._data } = createData

        const checkAsset: any = await this.assetListService.getById(assetId) 

        if (checkAsset.error) {

            await this.actionRecordService.saveRecord({
                actionName: 'Create Repair Record',
                actionMethod: 'POST',
                actionFrom: 'Repair Record',
                actionData: createData,
                actionSuccess: 'FAILURE',
                createdAt: new Date()
            })

            return {
                error: checkAsset.error
            }
        } else {
            const finalData = {
                assetId,
                ..._data,
                createdAt: new Date(),
                status: 1
            }

            const create = new this.repairRecordModel(finalData)
            const res = await create.save()
            if (res._id) {
                await this.actionRecordService.saveRecord({
                    actionName: 'Create Repair Record',
                    actionMethod: 'POST',
                    actionFrom: 'Repair Record',
                    actionData: finalData,
                    actionSuccess: 'Success',
                    createdAt: new Date()
                })

                return {
                    finish: true,
                    message: 'Save Success!'
                }
            } else {
                return {
                    finish: false,
                    error: 'Ooops! Something went wrong! Please try again!'
                }
            }
        }
    }

    async update(updateData: UpdateRepairRecordDto) {
        const { _id, ..._data } = updateData

        const checkData = await this.repairRecordModel.findOne({ _id }).exec()

        if (checkData?.status === 1) {

            const finalData = {
                ..._data,
                updatedAt: new Date()
            }

            await this.actionRecordService.saveRecord({
                actionName: 'Update Repair Record',
                actionMethod: 'POST',
                actionFrom: 'Repair Record',
                actionData: finalData,
                actionSuccess: 'Sussess',
                createdAt: new Date()
            })


            return await this.repairRecordModel.updateOne({ _id}, finalData).exec()
        } else {

            await this.actionRecordService.saveRecord({
                actionName: 'Update Repair Record',
                actionMethod: 'POST',
                actionFrom: 'Repair Record',
                actionData: updateData,
                actionSuccess: 'FAILURE',
                createdAt: new Date()
            })

            return {
                error: 'This record has been voided! Please contact admin!'
            }
        }

        
    }

    async invalidate(_id: string) {
        const checkData = await this.repairRecordModel.findOne({ _id }).exec()

        if (checkData?.status === 0) {
            await this.actionRecordService.saveRecord({
                actionName: 'Void Repair Record',
                actionMethod: 'GET',
                actionFrom: 'Repair Record',
                actionData: {
                    _id
                },
                actionSuccess: 'FAILURE',
                createdAt: new Date()
            })

            return {
                error: 'This record has been invalidated! Please contact admin!'
            }
         } else {
            const res = await this.repairRecordModel.updateOne({ _id}, {
                status: 0,
                updatedAt: new Date()
            }).exec()
        
            if (res.modifiedCount === 1) {
                await this.actionRecordService.saveRecord({
                    actionName: 'Void Repair Record',
                    actionMethod: 'GET',
                    actionFrom: 'Repair Record',
                    actionData: {
                        _id,
                        status: 0,
                        updatedAt: new Date()
                    },
                    actionSuccess: 'Success',
                    createdAt: new Date()
                })


                return {
                    message: 'Invalidate successfully!'
                }
            } else {
                return {
                    error: 'Ooops! Something went wrong! Please try again!'
                }
            }
         }
    }

    async listWithFilter(query: ListRepairRecordDto) {
        const { dateRange, assetCode, deptIds, typeIds, placeIds } = query

        const finalFilter = {
            status: 1,
            ... dateRange && dateRange.length > 0 ? { createdAt: { $gte: dateRange[0], $lte: dateRange[1]} } : {},
        }

        const lists = await this.repairRecordModel.aggregate([
            {
                $match: finalFilter
            },
            {
                $lookup: {
                    from: 'assetlists',
                    let: { assetIdStr: { $toObjectId: '$assetId' } }, // assetId as assetIdStr
                    pipeline: [
                        { 
                            $match: { 
                                $expr: { $eq: ['$_id', '$$assetIdStr'] }, 
                                ...assetCode ? { assetCode} : {},
                                ...typeIds && typeIds.length > 0 ? { typeId: { $in: typeIds }} : {},
                                ...deptIds && deptIds.length > 0 ? { deptId: { $in: deptIds }} : {},
                                ...placeIds && placeIds.length > 0 ? { placeId: { $in: placeIds }} : {}
                            }
                        },
                        {
                            $lookup: {
                              from: 'locations', // Ensure correct collection name
                              let: { placeIdStr: { $toObjectId: '$placeId' } }, // Convert placeId to ObjectId
                              pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$placeIdStr'] } } }],
                              as: 'location'
                            }
                        },
                        {
                            $lookup: {
                                from: 'departments', // Ensure correct collection name
                                let: { deptIdStr: { $toObjectId: '$deptId' } }, // Convert deptId to ObjectId
                                pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$deptIdStr'] } } }],
                                as: 'department'
                            }
                        },
                        {
                            $lookup: {
                                from: 'assettypes', // Ensure correct collection name
                                let: { typeIdStr: { $toObjectId: '$typeId' } }, // Convert deptId to ObjectId
                                pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$typeIdStr'] } } }],
                                as: 'assettype'
                            }
                        },
                        { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } },
                        { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
                        { $unwind: { path: '$assettype', preserveNullAndEmptyArrays: true } }
                    ],
                  as: 'assetlist'
                }
            },
            { $unwind: { path: '$assetlist', preserveNullAndEmptyArrays: true } }
        ]).exec()

        let newLists = lists.map((item: any) => {
            return {
                ...item,
                maintenanceReriod: item.maintenanceReriod ? 'true' : 'false',
                assetCode: item.assetlist?.assetCode ?? '',
                assetName: item.assetlist?.assetName ?? ''
            }
        })

        return newLists
    }

    async listAndPage(query: ListRepairRecordDto) {
        const { page, limit, dateRange, assetCode, deptIds, typeIds, placeIds } = query

        const skip = (page - 1) * limit

        const finalFilter = {
            status: 1,
            ... dateRange && dateRange.length > 0 ? { createdAt: { $gte: dateRange[0], $lte: dateRange[1]} } : {}
        }

        const lists = await this.repairRecordModel.aggregate([
            {
                $match: finalFilter
            },
            {
                $lookup: {
                    from: 'assetlists',
                    let: { assetIdStr: { $toObjectId: '$assetId' } }, // assetId as assetIdStr
                    pipeline: [
                        { 
                            $match: { 
                                $expr: { $eq: ['$_id', '$$assetIdStr'] }, 
                                ...assetCode ? { assetCode} : {},
                                ...typeIds && typeIds.length > 0 ? { typeId: { $in: typeIds }} : {},
                                ...deptIds && deptIds.length > 0 ? { deptId: { $in: deptIds }} : {},
                                ...placeIds && placeIds.length > 0 ? { placeId: { $in: placeIds }} : {}
                            }
                        },
                        {
                            $lookup: {
                              from: 'locations', // Ensure correct collection name
                              let: { placeIdStr: { $toObjectId: '$placeId' } }, // Convert placeId to ObjectId
                              pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$placeIdStr'] } } }],
                              as: 'location'
                            }
                        },
                        {
                            $lookup: {
                                from: 'departments', // Ensure correct collection name
                                let: { deptIdStr: { $toObjectId: '$deptId' } }, // Convert deptId to ObjectId
                                pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$deptIdStr'] } } }],
                                as: 'department'
                            }
                        },
                        {
                            $lookup: {
                                from: 'assettypes', // Ensure correct collection name
                                let: { typeIdStr: { $toObjectId: '$typeId' } }, // Convert deptId to ObjectId
                                pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$typeIdStr'] } } }],
                                as: 'assettype'
                            }
                        },
                        { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } },
                        { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
                        { $unwind: { path: '$assettype', preserveNullAndEmptyArrays: true } }
                    ],
                  as: 'assetlist'
                }
            },
            { $unwind: { path: '$assetlist', preserveNullAndEmptyArrays: true } },
            { $skip: skip },
            { $limit: limit },  
        ]).exec()

        const total = await this.repairRecordModel.aggregate([
            {
                $match: finalFilter
            },
            {
                $lookup: {
                    from: 'assetlists',
                    let: { assetIdStr: { $toObjectId: '$assetId' } }, // assetId as assetIdStr
                    pipeline: [
                        { 
                            $match: { 
                                $expr: { $eq: ['$_id', '$$assetIdStr'] }, 
                                ...assetCode ? { assetCode} : {},
                                ...typeIds && typeIds.length > 0 ? { typeId: { $in: typeIds }} : {},
                                ...deptIds && deptIds.length > 0 ? { deptId: { $in: deptIds }} : {},
                                ...placeIds && placeIds.length > 0 ? { placeId: { $in: placeIds }} : {}
                            }
                        }
                    ],
                  as: 'assetlist'
                }
            },
            { $unwind: { path: '$assetlist', preserveNullAndEmptyArrays: true } },
            {
                $facet: {
                  counts: [{ $count: 'total' }], 
                  data: [ 
                    { $sort: { _id: -1 } }
                  ]
                }
            }
        ]).exec()

        const totalCount = total?.[0]?.counts?.[0]?.total ?? 0

        return {
            total: totalCount,
            page,
            limit,
            totalPages: Math.ceil(totalCount / limit),
            lists,
        }
    }

    async importData(createDatas: UploadRepairRecordDto[]) {
        for (const data of createDatas) {
            let { 
                assetCode, 
                assetName, 
                maintenanceReriod, 
                repairAmount, 
                maintenanceDate,
                maintenanceFinishDate,
                repairInvoiceDate,
                ..._rrData 
            } = data

            const assetData = await this.assetListModel.findOne({
                ...assetCode ? { assetCode } : {},
                ...assetName ? { assetName } : {},
                status: 1
            }).exec()

            if (assetData?._id) {
                if (typeof maintenanceReriod === 'string') {
                    if (maintenanceReriod === 'Yes') {
                        maintenanceReriod = true
                    } else {
                        maintenanceReriod = false
                    }
                }

                if (typeof repairAmount === 'string') {
                    repairAmount = Number(repairAmount)
                }

                const finalData = {
                    assetId: assetData._id.toString(),
                    maintenanceReriod,
                    repairAmount,
                    repairInvoiceDate,
                    maintenanceFinishDate,
                    maintenanceDate,
                    ..._rrData,
                    createdAt: new Date(),
                    status: 1
                }

                const create = new this.repairRecordModel(finalData)
                await create.save()

                await this.actionRecordService.saveRecord({
                    actionName: 'Upload Repair Record',
                    actionMethod: 'POST',
                    actionFrom: 'Repair Record',
                    actionData: finalData,
                    actionSuccess: 'Success',
                    createdAt: new Date()
                })
            }
        }
    }
}