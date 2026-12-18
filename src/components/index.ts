/**
 * @file 系统自定义组件插件入口
 * @description 为应用保留统一的组件注册位置，后续新增全局组件时只需在此安装。
 */
import { type App } from "vue";
import SvgIcon from "./svg-icon";
import CheckSelect from "./check-select";
import ImgUpload from "./img-upload";
import WebEditor from "./web-editor";
import InputField from "./input-field";
import SearchField from "./search-field";
import ActionBar from "./action-bar";
import DataTable from "./data-table";
import InputForm from "./input-form";
import SearchForm from "./search-form";
import DialogForm from "./dialog-form";
import SearchPage from "./search-page";

export * from "./svg-icon";
export * from "./check-select";
export * from "./img-upload";
export * from "./web-editor";
export * from "./input-field";
export * from "./search-field";
export * from "./action-bar";
export * from "./data-table";
export * from "./input-form";
export * from "./search-form";
export * from "./dialog-form";
export * from "./search-page";

export default {
    /**
     * 安装项目自定义组件插件。
     * @param vueAppInstance 当前 Vue 应用实例。
     * @param options 组件插件扩展配置，当前暂未使用。
     * @returns 无返回值；后续自定义组件会在此处注册到应用实例。
     */
    install: function (vueAppInstance: App, options?: Record<string, any>) {
        vueAppInstance.component(SvgIcon.name!, SvgIcon);
        vueAppInstance.component(CheckSelect.name!, CheckSelect);
        vueAppInstance.component(ImgUpload.name!, ImgUpload);
        vueAppInstance.component(WebEditor.name!, WebEditor);
        vueAppInstance.component(InputField.name!, InputField);
        vueAppInstance.component(SearchField.name!, SearchField);
        vueAppInstance.component(ActionBar.name!, ActionBar);
        vueAppInstance.component(DataTable.name!, DataTable);
        vueAppInstance.component(InputForm.name!, InputForm);
        vueAppInstance.component(SearchForm.name!, SearchForm);
        vueAppInstance.component(DialogForm.name!, DialogForm);
        vueAppInstance.component(SearchPage.name!, SearchPage);
    }
};
