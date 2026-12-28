---
title: AWS S3 정적 웹사이트 배포
description: "AWS S3에 정적 웹사이트를 배포하는 버킷 설정과 AWS CLI 로그인, 업로드 방법을 정리한 문서이다."
type: raw
tags:
  - aws
  - s3
  - deploy
status: draft
sources:
  - id: s3-website-hosting
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html
    title: S3 정적 웹사이트 호스팅 공식 문서
  - id: s3-hosting-tutorial
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/HostingWebsiteOnS3Setup.html
    title: S3 정적 웹사이트 설정 튜토리얼
  - id: s3-website-endpoints
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteEndpoints.html
    title: S3 웹사이트 엔드포인트 공식 문서
  - id: s3-bucket-naming
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html
    title: S3 버킷 이름 규칙 공식 문서
  - id: s3-iam-policy
    resource: https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-policies-s3.html
    title: S3 IAM 정책 예시 공식 문서
  - id: iam-policy-version
    resource: https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_version.html
    title: IAM 정책 Version 공식 문서
  - id: iam-access-keys
    resource: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html
    title: IAM 액세스 키 공식 문서
  - id: aws-cli-install
    resource: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
    title: AWS CLI 설치 공식 문서
  - id: aws-cli-login
    resource: https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html
    title: AWS CLI 로그인 공식 문서
  - id: aws-s3-sync
    resource: https://docs.aws.amazon.com/cli/latest/reference/s3/sync.html
    title: aws s3 sync 공식 문서
created: 2023-07-02
modified: 2026-12-29
verified: 2026-12-29
---

S3(Simple Storage Service)는 파일을 객체로 저장하고 인터넷으로 접근할 수 있게 하는 AWS의 저장소 서비스이다.
React 앱의 빌드 결과처럼 서버에서 실행할 코드가 없는 파일을 업로드하면 정적 웹사이트로 사용할 수 있다.[^s3-website-hosting]

## 호스팅 방식 선택

S3의 웹사이트 엔드포인트는 HTTPS를 지원하지 않는다.[^s3-website-endpoints]
AWS는 S3에 저장한 정적 웹사이트에 Amplify Hosting을 권장한다.[^s3-website-hosting]

| **방식**               | **HTTPS** | **버킷 공개** | **용도**                       |
| :--------------------- | :-------: | :-----------: | :----------------------------- |
| S3 웹사이트 엔드포인트 |  미지원   |     필요      | 학습, 임시 확인                |
| Amplify Hosting        |   지원    |    불필요     | 별도 설정이 적은 웹사이트 운영 |
| CloudFront와 S3        |   지원    |    불필요     | 캐시와 도메인을 직접 설정      |

이 문서에서는 S3 웹사이트 엔드포인트를 사용하는 방법을 설명한다.

## 버킷 생성

1. S3 콘솔에서 `버킷 만들기`를 선택한다.
2. 버킷 이름을 입력한다. 일반 버킷의 이름은 다른 AWS 계정의 버킷과도 중복될 수 없다.[^s3-bucket-naming]
3. 사용자와 가까운 리전을 선택한다. e.g. 서울 `ap-northeast-2`
4. 나머지 설정은 기본값으로 두고 버킷을 생성한다.

## 웹사이트 설정

### 정적 웹사이트 호스팅

1. 버킷의 `속성` 탭에서 `정적 웹 사이트 호스팅`의 `편집`을 선택한다.
2. `정적 웹 사이트 호스팅`을 활성화한다.
3. 인덱스 문서에 `index.html`을 입력한다.
4. 오류 문서에 표시할 파일을 입력한다. React Router처럼 브라우저에서 경로를 처리하는 앱은 `index.html`을 입력한다.

### 퍼블릭 액세스 허용

버킷은 기본적으로 퍼블릭 액세스가 차단되어 있어, 업로드한 파일의 주소로 접속하면 `AccessDenied`가 표시된다.
차단을 해제하고 아래 정책을 추가하면 누구나 버킷의 파일을 읽을 수 있으므로, 공개할 파일만 저장하는 버킷에 적용한다.[^s3-hosting-tutorial]

1. `권한` 탭의 `퍼블릭 액세스 차단(버킷 설정)`에서 `모든 퍼블릭 액세스 차단`을 해제한다.
2. `버킷 정책`에 다음 정책을 입력한다.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::<버킷 이름>/*"
    }
  ]
}
```

| **항목**    | **의미**                                                                |
| :---------- | :---------------------------------------------------------------------- |
| `Version`   | 정책 문법의 버전이며 `2012-10-17`을 사용한다.[^iam-policy-version]      |
| `Sid`       | 정책 안에서 각 항목을 구분하는 이름이다.                                |
| `Effect`    | 접근을 허용할지 거부할지 지정한다.                                      |
| `Principal` | 정책을 적용할 대상이며 `*`는 모든 사용자이다.                           |
| `Action`    | 허용할 작업이며 `s3:GetObject`는 파일 읽기이다.                         |
| `Resource`  | 대상 리소스의 ARN(Amazon Resource Name)이며 `/*`는 버킷의 모든 파일이다. |

## AWS CLI 설정

AWS CLI는 터미널에서 AWS 서비스를 사용하는 도구이다.
[설치 프로그램](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)으로 설치하고 새 터미널에서 버전을 확인한다.[^aws-cli-install]

```bash
aws --version
```

### 로그인

`aws login`은 브라우저에서 AWS 콘솔 계정으로 로그인하고 임시 자격 증명을 발급받는다.[^aws-cli-login]
액세스 키를 컴퓨터에 저장하지 않아도 되며, AWS CLI 2.32.0 이상에서 사용할 수 있다.
IAM 사용자에게는 `SignInLocalDevelopmentAccess` 정책이 필요하다.

```bash
aws login --profile <프로필명>
```

`aws configure`로 저장하는 액세스 키는 장기 자격 증명이므로 임시 자격 증명을 사용할 수 없을 때만 생성한다.
루트 사용자의 액세스 키는 생성하지 않는다.[^iam-access-keys]

### 업로드 권한

업로드에 사용할 IAM 사용자나 역할에는 대상 버킷에 필요한 권한만 부여한다.[^s3-iam-policy]

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<버킷 이름>"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::<버킷 이름>/*"
    }
  ]
}
```

## 배포

`aws s3 sync`는 새로 추가되거나 변경된 파일을 버킷에 업로드한다.
`--delete`는 빌드 폴더에 없는 파일을 버킷에서 삭제하므로, `--dryrun`으로 변경될 파일을 먼저 확인한다.[^aws-s3-sync]

```bash
npm run build
aws s3 sync <빌드 폴더> s3://<버킷 이름> --delete --dryrun --profile <프로필명>
```

출력된 목록이 맞으면 `--dryrun`을 제외하고 실행한다.

```bash
aws s3 sync <빌드 폴더> s3://<버킷 이름> --delete --profile <프로필명>
```

배포한 웹사이트의 주소는 `속성` 탭의 `정적 웹 사이트 호스팅`에서 확인한다.
push할 때 자동으로 배포하는 방법은 [GitHub Actions workflow 설정](../git/git-github-actions.md#aws-s3-배포)을 참고한다.

[^s3-website-hosting]: [S3: 정적 웹사이트 호스팅](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html)

[^s3-hosting-tutorial]: [S3: 정적 웹사이트 설정](https://docs.aws.amazon.com/AmazonS3/latest/userguide/HostingWebsiteOnS3Setup.html)

[^s3-website-endpoints]: [S3: 웹사이트 엔드포인트](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteEndpoints.html)

[^s3-bucket-naming]: [S3: 버킷 이름 규칙](https://docs.aws.amazon.com/AmazonS3/latest/userguide/bucketnamingrules.html)

[^s3-iam-policy]: [S3: IAM 정책 예시](https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-policies-s3.html)

[^iam-policy-version]: [IAM: Version](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_version.html)

[^iam-access-keys]: [IAM: 액세스 키](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html)

[^aws-cli-install]: [AWS CLI: 설치](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)

[^aws-cli-login]: [AWS CLI: aws login](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html)

[^aws-s3-sync]: [AWS CLI: s3 sync](https://docs.aws.amazon.com/cli/latest/reference/s3/sync.html)
