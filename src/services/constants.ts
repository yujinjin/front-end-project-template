/**
 * @file 页面通用常量
 * @description 集中维护分页默认值和操作权限 code，避免页面自行拼接同一业务标识。
 */

/** 列表默认分页大小，需与后端分页上限保持一致。 */
export const PAGE_ITEMS = 50;

/**
 * 页面操作权限 code。
 * @description 权限指令和操作按钮使用这些稳定标识进行匹配，新增操作时应同步权限配置。
 */
export const HANDLE_CODES = {
    CREATE: "CREATE", // 创建
    DELETE: "DELETE", // 删除
    UPDATE: "UPDATE", // 更新
    VIEW: "VIEW", // 查看
    QUERY: "QUERY", // 查询
    IMPORT: "IMPORT", // 导入
    LOGS: "LOGS", // 日志
    EXPORT: "EXPORT", // 导出
    DOWNLOAD: "DOWNLOAD", // 下载
    RESET: "RESET", // 重置
    ONSHELF: "ONSHELF", // 上线
    OFFSHELF: "OFFSHELF", // 下线
    ENABLE: "ENABLE", // 启用
    DISABLE: "DISABLE", // 禁用
    SEARCH: "SEARCH", // 查看
    CUSTOM: "CUSTOM", // 自定义列
    AUTH: "AUTH", // 授权
    SUBMIT: "SUBMIT", // 提交
    COPY: "COPY", //复制
    PASTE: "PASTE", //粘贴
    PASS: "PASS", //通过
    REFUSE: "REFUSE", //拒绝
    MONITOR: "MONITOR", //监控
    CANCEL: "CANCEL", // 取消
    BATCHCREATE: "BATCHCREATE", // 批量新增
    BATCHCANCEL: "BATCHCANCEL", // 批量取消
    BATCHDELETE: "BATCHDELETE", // 批量删除
    BATCHEXAMINE: "BATCHEXAMINE", //批量审核
    BATCHUPDATE: "BATCHUPDATE", //批量修改
    BATCHSUBMIT: "BATCHSUBMIT", //批量提交
    BATCHRESET: "BATCHRESET", //批量撤回
    BATCHAUTH: "BATCHAUTH" //批量授权
};
