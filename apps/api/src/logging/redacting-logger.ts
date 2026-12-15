import { ConsoleLogger, type LogLevel } from "@nestjs/common";
import { redactArgument } from "./redact";

/** Nest logger whose every message and context argument passes through the redactor first. */
export class RedactingLogger extends ConsoleLogger {
  override log(message: unknown, ...rest: unknown[]): void {
    super.log(redactArgument(message), ...this.clean(rest));
  }
  override error(message: unknown, ...rest: unknown[]): void {
    super.error(redactArgument(message), ...this.clean(rest));
  }
  override warn(message: unknown, ...rest: unknown[]): void {
    super.warn(redactArgument(message), ...this.clean(rest));
  }
  override debug(message: unknown, ...rest: unknown[]): void {
    super.debug(redactArgument(message), ...this.clean(rest));
  }
  override verbose(message: unknown, ...rest: unknown[]): void {
    super.verbose(redactArgument(message), ...this.clean(rest));
  }
  override fatal(message: unknown, ...rest: unknown[]): void {
    super.fatal(redactArgument(message), ...this.clean(rest));
  }

  /** Stack traces can embed message text, so Error arguments and raw stack strings are reduced to safe forms. */
  private clean(args: unknown[]): unknown[] {
    return args.map(redactArgument);
  }
}

export function createRedactingLogger(levels?: LogLevel[]): RedactingLogger {
  return new RedactingLogger({ logLevels: levels });
}
