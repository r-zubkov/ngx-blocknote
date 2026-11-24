import {
  ApplicationRef,
  EnvironmentInjector,
  InputSignalWithTransform,
  Signal,
  Type,
  createComponent,
} from "@angular/core";

type ViewInputValue<Input> =
  Input extends Signal<infer Read>
    ? Input extends InputSignalWithTransform<Read, infer Write>
      ? Write
      : Input
    : Input;

type ViewInputs<Component> = {
  [Key in Extract<keyof Component, string>]?: ViewInputValue<Component[Key]>;
};

interface AngularViewOptions<Component> {
  readonly component: Type<Component>;
  readonly environmentInjector: EnvironmentInjector;
  readonly hostElement: HTMLElement;
  readonly inputs: ViewInputs<NoInfer<Component>>;
  readonly findContentDOM?: (host: HTMLElement) => HTMLElement | null;
}

export function createAngularView<Component>({
  component,
  environmentInjector,
  hostElement,
  inputs,
  findContentDOM,
}: AngularViewOptions<Component>) {
  const applicationRef = environmentInjector.get(ApplicationRef);
  const componentRef = createComponent(component, {
    environmentInjector,
    hostElement,
  });
  let attached = false;
  let destroyed = false;

  function destroy(): void {
    if (destroyed) {
      return;
    }

    destroyed = true;
    try {
      if (attached) {
        applicationRef.detachView(componentRef.hostView);
      }
    } finally {
      componentRef.destroy();
    }
  }

  function update(nextInputs: ViewInputs<Component>): void {
    if (destroyed) {
      return;
    }

    for (const [name, value] of Object.entries(nextInputs)) {
      componentRef.setInput(name, value);
    }
    componentRef.changeDetectorRef.detectChanges();
  }

  try {
    applicationRef.attachView(componentRef.hostView);
    attached = true;
    update(inputs);

    const contentDOM = findContentDOM?.(hostElement) ?? undefined;
    if (
      findContentDOM &&
      (!contentDOM ||
        contentDOM === hostElement ||
        !hostElement.contains(contentDOM))
    ) {
      throw new Error(
        "The Angular renderer must provide a contentDOM descendant.",
      );
    }

    return { dom: hostElement, contentDOM, update, destroy };
  } catch (renderError) {
    try {
      destroy();
    } catch (destroyError) {
      throw new AggregateError(
        [renderError, destroyError],
        "Angular view rendering and cleanup both failed.",
        { cause: destroyError },
      );
    }
    throw renderError;
  }
}
