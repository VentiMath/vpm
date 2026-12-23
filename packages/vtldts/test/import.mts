import { getDomain, parse, getPublicSuffix } from "vtldts";
const domain: string | null = getDomain("a.b.co.uk");
const suffix: string | null = getPublicSuffix("a.com");
const label: string | null = parse("a.io").domainWithoutSuffix;
