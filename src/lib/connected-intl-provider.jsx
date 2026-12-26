import PropTypes from 'prop-types';
import React from 'react';
import {IntlProvider as ReactIntlProvider} from 'react-intl';
import {connect} from 'react-redux';

const mapStateToProps = state => ({
    locale: state.locales.locale,
    messages: state.locales.messages,
    isRtl: state.locales.isRtl
});

/**
 * Keeps <html lang> / <html dir> in sync with the selected editor language.
 * The GUI already sets dir on its own containers; syncing the document element
 * makes screen readers, the Cairo font stack and portalled UI behave correctly
 * for Arabic (the academy default) as well.
 */
class DocumentLanguage extends React.Component {
    componentDidMount () {
        this.syncDocumentLanguage();
    }
    componentDidUpdate () {
        this.syncDocumentLanguage();
    }
    syncDocumentLanguage () {
        const {isRtl, locale} = this.props;
        const root = document.documentElement;
        if (locale && root.lang !== locale) {
            root.lang = locale;
        }
        const dir = isRtl ? 'rtl' : 'ltr';
        if (root.dir !== dir) {
            root.dir = dir;
        }
    }
    render () {
        return null;
    }
}

DocumentLanguage.propTypes = {
    isRtl: PropTypes.bool,
    locale: PropTypes.string
};

const IntlProviderWrapper = ({children, isRtl, locale, messages}) => (
    <React.Fragment>
        <DocumentLanguage
            isRtl={isRtl}
            locale={locale}
        />
        {/* key: remount the provider when the locale changes (same behaviour as
            the upstream provider, which used the locale as a React key). */}
        <ReactIntlProvider
            key={locale}
            locale={locale}
            messages={messages}
        >
            {children}
        </ReactIntlProvider>
    </React.Fragment>
);

IntlProviderWrapper.propTypes = {
    children: PropTypes.node,
    isRtl: PropTypes.bool,
    locale: PropTypes.string,
    messages: PropTypes.object
};

export default connect(mapStateToProps)(IntlProviderWrapper);
