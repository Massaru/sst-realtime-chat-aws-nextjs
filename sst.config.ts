/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "aws-realtime-nextjs",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws",
    };
  },
  async run() {
    const realtime = new sst.aws.Realtime("MyRealtime", {
      authorizer: "authorizer.handler",
    });

    new sst.aws.Nextjs("MyWeb", {
      link: [realtime],
      transform: {
        server(args, opts, name) {
          args.runtime = "nodejs22.x";
        },
      },
    });
  },
});
