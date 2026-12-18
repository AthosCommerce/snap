import { h } from 'preact';
import { useLayoutEffect } from 'preact/hooks';
import { render } from '@testing-library/preact';

import { useBodyClass } from './useBodyClass';

const Consumer = ({ className, isOpen }: { className?: string; isOpen: boolean }) => {
	useBodyClass(className, isOpen);
	return <div />;
};

describe('useBodyClass', () => {
	beforeEach(() => {
		document.body.className = 'siteClass';
	});

	afterEach(() => {
		document.body.className = '';
	});

	it('adds the class while open and removes it on close', () => {
		expect(document.body.className).toBe('siteClass');

		const rendered = render(<Consumer className="ssTestOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssTestOpen');

		rendered.rerender(<Consumer className="ssTestOpen" isOpen={false} />);
		expect(document.body.className).toBe('siteClass');
	});

	it('does not add the class while closed', () => {
		render(<Consumer className="ssTestOpen" isOpen={false} />);
		expect(document.body.className).toBe('siteClass');
	});

	it('removes the class on unmount', () => {
		const rendered = render(<Consumer className="ssTestOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssTestOpen');

		rendered.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('does nothing when className is undefined', () => {
		const rendered = render(<Consumer isOpen={true} />);
		expect(document.body.className).toBe('siteClass');

		rendered.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('keeps a shared class until the last open user closes', () => {
		const first = render(<Consumer className="ssTestOpen" isOpen={true} />);
		const second = render(<Consumer className="ssTestOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssTestOpen');

		first.rerender(<Consumer className="ssTestOpen" isOpen={false} />);
		expect(document.body.className).toBe('siteClass ssTestOpen');

		second.unmount();
		expect(document.body.className).toBe('siteClass');

		// the count went back to 0, so a fresh open/close cycle still adds and removes the class
		first.rerender(<Consumer className="ssTestOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssTestOpen');
		first.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('closing one class leaves a different open class in place', () => {
		const outer = render(<Consumer className="ssOuterOpen" isOpen={true} />);
		const inner = render(<Consumer className="ssInnerOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssOuterOpen ssInnerOpen');

		inner.rerender(<Consumer className="ssInnerOpen" isOpen={false} />);
		expect(document.body.className).toBe('siteClass ssOuterOpen');

		outer.unmount();
		inner.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('swaps the class when className changes while open', () => {
		const rendered = render(<Consumer className="ssFirstOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssFirstOpen');

		rendered.rerender(<Consumer className="ssSecondOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssSecondOpen');

		rendered.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('adds and removes each class when className holds several separated by whitespace', () => {
		const rendered = render(<Consumer className="  ssFirstOpen   ssSecondOpen " isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssFirstOpen ssSecondOpen');

		rendered.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('counts each class separately when one is shared with another user', () => {
		const both = render(<Consumer className="ssFirstOpen ssSecondOpen" isOpen={true} />);
		const second = render(<Consumer className="ssSecondOpen" isOpen={true} />);
		expect(document.body.className).toBe('siteClass ssFirstOpen ssSecondOpen');

		both.unmount();
		expect(document.body.className).toBe('siteClass ssSecondOpen');

		second.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('does nothing when className is only whitespace', () => {
		render(<Consumer className="  " isOpen={true} />);
		expect(document.body.className).toBe('siteClass');
	});

	it('leaves a class that was already on body in place after the last user closes', () => {
		const first = render(<Consumer className="siteClass" isOpen={true} />);
		const second = render(<Consumer className="siteClass" isOpen={true} />);
		expect(document.body.className).toBe('siteClass');

		first.unmount();
		expect(document.body.className).toBe('siteClass');

		second.unmount();
		expect(document.body.className).toBe('siteClass');
	});

	it('checks body again on each open, so a class the site has since removed is cleaned up', () => {
		const rendered = render(<Consumer className="siteClass" isOpen={true} />);
		rendered.rerender(<Consumer className="siteClass" isOpen={false} />);
		expect(document.body.className).toBe('siteClass');

		document.body.classList.remove('siteClass');
		rendered.rerender(<Consumer className="siteClass" isOpen={true} />);
		expect(document.body.className).toBe('siteClass');

		rendered.rerender(<Consumer className="siteClass" isOpen={false} />);
		expect(document.body.className).toBe('');
	});

	it('has added the class by the time layout effects run, before paint', () => {
		// a parent's layout effect runs after its children's layout effects and before any passive effect
		let classNameInLayoutEffect: string | undefined;
		const Parent = () => {
			useLayoutEffect(() => {
				classNameInLayoutEffect = document.body.className;
			}, []);
			return <Consumer className="ssTestOpen" isOpen={true} />;
		};

		render(<Parent />);
		expect(classNameInLayoutEffect).toBe('siteClass ssTestOpen');
	});
});
