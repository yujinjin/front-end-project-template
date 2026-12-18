/**
 * @file 公共接口与浏览器下载工具
 * @description 统一封装表单提交、文件上传和多种下载方式，避免业务页面直接操作临时 DOM。
 */
import request, { type RequestConfig, type HttpResponse } from "./request";

/**
 * 文件下载配置。
 * @description `type` 决定浏览器触发下载的方式；method 未传时由 download 默认按 GET 处理。
 */
interface DownloadConfig {
    /** 下载地址；GET 参数会拼接到 URL，其他方式按对应提交方式发送。 */
    url: string;

    /** 请求方法，仅支持 get 和 post，未传时默认使用 get。 */
    method?: "get" | "post";

    /** 请求参数；GET 模式编码后拼接到 URL，POST 表单或 blob 模式作为请求数据发送。 */
    inputData?: Record<string, number | string | boolean>;

    /** 下载触发方式；blob 模式会读取响应内容并由浏览器生成下载链接。 */
    type: "iframe" | "form" | "a" | "open" | "blob";

    /** 下载文件名；未传时 blob 模式优先使用响应头文件名，否则使用时间戳。 */
    fileName?: string;
}

export default {
    /**
     * 通过动态 form 表单提交数据，适用于需要浏览器原生提交或触发下载的场景。
     * @param inputData 表单字段数据，会逐项转换为隐藏 input；空对象时仅提交空表单。
     * @param url 请求地址 URL。
     * @param method 请求方法，默认使用 post。
     * @returns 无返回值；方法会临时插入表单、提交后立即移除 DOM 节点。
     */
    formSubmit(inputData: Record<string, any>, url: string, method = "post") {
        const formElement = document.createElement("form");
        document.body.appendChild(formElement);
        Object.keys(inputData).forEach(key => {
            const hiddenInputElement = document.createElement("input");
            hiddenInputElement.type = "hidden";
            hiddenInputElement.name = key;
            hiddenInputElement.value = inputData[key];
            formElement.appendChild(hiddenInputElement);
        });
        formElement.enctype = "multipart/form-data";
        formElement.method = method;
        formElement.action = url;
        formElement.submit();
        document.body.removeChild(formElement);
    },

    /**
     * 将普通对象包装为 FormData 后上传文件或表单数据。
     * @param inputData 表单字段数据；仅在传入对象时追加字段，其他值会被视为空表单。
     * @param url 请求地址 URL。
     * @param requestConfig 额外请求配置，会与 multipart/form-data 请求头合并。
     * @returns 返回统一 request 请求 Promise，成功和失败处理遵循 request 拦截器规则。
     */
    upload(inputData: Record<string, any>, url: string, requestConfig?: RequestConfig) {
        const formData = new FormData();
        if (inputData && typeof inputData === "object") {
            for (const key in inputData) {
                formData.append(key, inputData[key]);
            }
        }
        // 统一交给 request 处理 multipart 请求头和响应错误，调用方无需重复实现上传异常逻辑。
        return request(
            Object.assign(
                {
                    url,
                    data: formData
                },
                requestConfig || {},
                {
                    headers: Object.assign({}, requestConfig?.headers || {}, {
                        "Content-Type": "multipart/form-data"
                    })
                }
            )
        );
    },

    /**
     * 按指定策略触发文件下载，支持 iframe、form、a 标签、新窗口和 blob 五种方式。
     * @param downloadConfig 下载配置；method 非 post 时按 get 处理，get 参数会拼接到 URL 上。
     * @returns 无业务返回值；blob 模式会等待接口返回并触发浏览器下载，其余模式只触发下载副作用。
     */
    async download(downloadConfig: DownloadConfig) {
        downloadConfig = Object.assign({ method: "get", type: "iframe" }, downloadConfig);
        // 下载接口只支持 GET 和 POST，其他值统一降级为 GET，避免生成浏览器不支持的提交方式。
        downloadConfig.method = downloadConfig.method?.toLowerCase() === "post" ? "post" : "get";
        const iframeElement: HTMLIFrameElement = document.createElement("iframe");
        iframeElement.name = "downloadIframe" + new Date().getTime();
        iframeElement.style.display = "none";
        document.body.appendChild(iframeElement);
        if (downloadConfig.inputData && downloadConfig.method === "get") {
            const parameters: string[] = [];
            Object.keys(downloadConfig.inputData).forEach(key => {
                parameters.push(key + "=" + encodeURIComponent(String(downloadConfig.inputData![key])));
            });
            if (parameters.length > 0) {
                // 已有查询参数时使用 & 连接，避免覆盖 URL 中原有的筛选条件。
                downloadConfig.url += (downloadConfig.url.indexOf("?") > 0 ? "&" : "?") + parameters.join("&");
            }
        }
        switch (downloadConfig.type) {
            case "iframe":
                iframeElement.src = downloadConfig.url;
                break;
            case "form": {
                const formElement: HTMLFormElement = document.createElement("form");
                formElement.method = downloadConfig.method || "post";
                if (downloadConfig.inputData && downloadConfig.method === "post") {
                    Object.keys(downloadConfig.inputData).forEach(key => {
                        const hiddenInputElement = document.createElement("input");
                        hiddenInputElement.type = "hidden";
                        hiddenInputElement.name = key;
                        hiddenInputElement.value = String(downloadConfig.inputData![key]);
                        formElement.appendChild(hiddenInputElement);
                    });
                }
                formElement.action = downloadConfig.url;
                formElement.target = iframeElement.name;
                document.body.appendChild(formElement);
                formElement.submit();
                document.body.removeChild(formElement);
                break;
            }
            case "open":
                window.open(downloadConfig.url, iframeElement.name);
                break;
            case "a": {
                const aElement = document.createElement("a");
                if (downloadConfig.fileName) {
                    aElement.setAttribute("download", downloadConfig.fileName);
                }
                aElement.setAttribute("href", downloadConfig.url);
                aElement.setAttribute("target", iframeElement.name);
                aElement.click();
                break;
            }
            case "blob": {
                // blob 下载必须经过 request，以复用鉴权、超时和统一错误提示，再由当前方法创建浏览器下载链接。
                const {
                    data,
                    headers: { "content-disposition": fileName }
                } = (await request({
                    url: downloadConfig.url,
                    method: downloadConfig.method,
                    data: downloadConfig.inputData,
                    responseType: "blob"
                })) as HttpResponse;
                if (!downloadConfig.fileName) {
                    if (fileName) {
                        // 优先使用服务端 content-disposition 提供的文件名，未提供时使用时间戳保证名称唯一。
                        downloadConfig.fileName = decodeURIComponent(fileName.split("filename=")[1]);
                    } else {
                        downloadConfig.fileName = new Date().getTime() + "";
                    }
                }
                const aElement = document.createElement("a");
                aElement.setAttribute("download", downloadConfig.fileName);
                aElement.setAttribute("href", window.URL.createObjectURL(data));
                aElement.setAttribute("target", iframeElement.name);
                aElement.click();
            }
        }
        /**
         * 下载 iframe 加载完成后的清理回调，避免临时 DOM 节点残留。
         * @returns 无返回值；仅移除当前下载 iframe。
         */
        iframeElement.onload = function () {
            document.body.removeChild(iframeElement);
        };
    },

    /**
     * 上传图片到通用图片上传接口。
     * @param inputData 图片文件和附加表单字段。
     * @param requestConfig 额外请求配置。
     * @returns 返回图片上传请求 Promise。
     */
    uploadImage(inputData: Record<string, any>, requestConfig?: RequestConfig) {
        // 图片上传与普通文件上传共用 multipart 封装，避免两套请求配置产生差异。
        return this.upload(inputData, "/common/uploadImage", requestConfig);
    }
};
