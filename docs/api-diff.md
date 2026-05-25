# API Diff Report

- 生成时间：2026-05-25T15:06:03+08:00
- Base URL：http://192.168.31.83:8083/v3/api-docs.yaml
- 工具：oasdiff (docker tufin/oasdiff:latest)
- 影响接口：2 / 新增接口：0 / 新增字段：6 / Breaking：0

## Breaking Changes

本次无破坏性变更。

## All Changes


### GET /settings
-  added the optional property `data/uuDispatchTimeoutMinutes` to the response with the `200` status
-  added the optional property `data/uuDriverCancelThreshold` to the response with the `200` status


### PUT /settings
-  added the new optional request property `uuDispatchTimeoutMinutes`
-  added the new optional request property `uuDriverCancelThreshold`
-  added the optional property `data/uuDispatchTimeoutMinutes` to the response with the `200` status
-  added the optional property `data/uuDriverCancelThreshold` to the response with the `200` status






