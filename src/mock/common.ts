/**
 * @file 通用接口 mock 数据
 * @description 提供上传图片等公共接口的本地模拟响应，统一通过 wrapResponse 保持响应结构一致。
 */
import Mock from "mockjs";
import wrapResponse from "./wrap-response";

export default [
    {
        url: "/common/uploadImage",
        type: "post",
        /**
         * 生成通用图片上传接口的模拟响应。
         * @returns 返回包装后的随机图片地址响应。
         */
        data: () => wrapResponse(Mock.Random.image(undefined, Mock.Random.color(), Mock.Random.color()))
    }
];
